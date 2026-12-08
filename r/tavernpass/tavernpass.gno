package tavernpass

import (
	"strconv"
	"time"

	"chain/runtime/unsafe"
)

const (
	TicketValid     = "VALID"
	TicketUsed      = "USED"
	TicketCancelled = "CANCELLED"
)

type Event struct {
	ID          string
	Name        string
	Description string
	Organizer   string
	Venue       string
	StartAt     int64
	EndAt       int64
	Capacity    int
	TicketCount int
	Active      bool
}

type Ticket struct {
	ID          string
	EventID     string
	Owner       string
	Status      string
	IssuedAt    int64
	CheckedInAt int64
}

var events = map[string]*Event{}
var eventOrder []string
var tickets = map[string]*Ticket{}
var ticketIDsByOwner = map[string][]string{}
var claimedTicketByEventAndOwner = map[string]string{}
var gateStaff = map[string]bool{}

func CreateEvent(_ realm, id string, name string, description string, venue string, startAt int64, endAt int64, capacity int) string {
	caller := unsafe.OriginCaller().String()
	if id == "" || name == "" || venue == "" {
		panic("event ID, name, and venue are required")
	}
	if events[id] != nil {
		panic("event ID already exists")
	}
	if startAt <= time.Now().Unix() || endAt <= startAt {
		panic("event time range is invalid")
	}
	if capacity <= 0 {
		panic("capacity must be greater than zero")
	}

	events[id] = &Event{
		ID:          id,
		Name:        name,
		Description: description,
		Organizer:   caller,
		Venue:       venue,
		StartAt:     startAt,
		EndAt:       endAt,
		Capacity:    capacity,
		Active:      true,
	}
	eventOrder = append(eventOrder, id)
	return id
}

func UpdateEvent(_ realm, id string, name string, description string, venue string, startAt int64, endAt int64, capacity int) {
	event := requireOrganizerEvent(id)
	if name == "" || venue == "" {
		panic("event name and venue are required")
	}
	if startAt <= time.Now().Unix() || endAt <= startAt {
		panic("event time range is invalid")
	}
	if capacity < event.TicketCount || capacity <= 0 {
		panic("capacity cannot be below tickets already issued")
	}

	event.Name = name
	event.Description = description
	event.Venue = venue
	event.StartAt = startAt
	event.EndAt = endAt
	event.Capacity = capacity
}

func SetEventStatus(_ realm, id string, active bool) {
	event := requireOrganizerEvent(id)
	event.Active = active
}

func ClaimTicket(_ realm, eventID string) string {
	event := events[eventID]
	if event == nil {
		panic("event not found")
	}
	now := time.Now().Unix()
	if !event.Active {
		panic("event is inactive")
	}
	if now >= event.StartAt {
		panic("ticket claims are closed")
	}
	if event.TicketCount >= event.Capacity {
		panic("event is sold out")
	}

	owner := unsafe.OriginCaller().String()
	claimKey := eventID + "|" + owner
	if claimedTicketByEventAndOwner[claimKey] != "" {
		panic("wallet already owns a ticket for this event")
	}

	ticketID := eventID + "-" + owner
	if tickets[ticketID] != nil {
		panic("ticket ID already exists")
	}
	tickets[ticketID] = &Ticket{
		ID:       ticketID,
		EventID:  eventID,
		Owner:    owner,
		Status:   TicketValid,
		IssuedAt: now,
	}
	claimedTicketByEventAndOwner[claimKey] = ticketID
	ticketIDsByOwner[owner] = append(ticketIDsByOwner[owner], ticketID)
	event.TicketCount++
	return ticketID
}

func CheckIn(_ realm, ticketID string) {
	ticket := tickets[ticketID]
	if ticket == nil {
		panic("ticket not found")
	}
	owner := unsafe.OriginCaller().String()
	if ticket.Owner != owner {
		panic("only the ticket owner can approve check-in")
	}
	if ticket.Status != TicketValid {
		panic("ticket is not valid")
	}
	event := events[ticket.EventID]
	now := time.Now().Unix()
	if event == nil || !event.Active || now < event.StartAt || now > event.EndAt {
		panic("event is not accepting check-in")
	}

	ticket.Status = TicketUsed
	ticket.CheckedInAt = now
}

func CancelTicket(_ realm, ticketID string) {
	ticket := tickets[ticketID]
	if ticket == nil {
		panic("ticket not found")
	}
	event := events[ticket.EventID]
	if event == nil || event.Organizer != unsafe.OriginCaller().String() {
		panic("only the event organizer can cancel a ticket")
	}
	if ticket.Status != TicketValid {
		panic("only a valid ticket can be cancelled")
	}
	ticket.Status = TicketCancelled
}

func AuthorizeGateStaff(_ realm, eventID string, wallet string) {
	requireOrganizerEvent(eventID)
	if wallet == "" {
		panic("staff wallet is required")
	}
	gateStaff[eventID+"|"+wallet] = true
}

func RevokeGateStaff(_ realm, eventID string, wallet string) {
	requireOrganizerEvent(eventID)
	gateStaff[eventID+"|"+wallet] = false
}

func GetEvent(_ realm, eventID string) *Event {
	return events[eventID]
}

func GetEvents(_ realm) []Event {
	result := make([]Event, 0, len(eventOrder))
	for _, eventID := range eventOrder {
		event := events[eventID]
		if event != nil && event.Active {
			result = append(result, *event)
		}
	}
	return result
}

func GetTicket(_ realm, ticketID string) *Ticket {
	return tickets[ticketID]
}

func GetTicketsByOwner(_ realm, wallet string) []Ticket {
	ids := ticketIDsByOwner[wallet]
	result := make([]Ticket, 0, len(ids))
	for _, id := range ids {
		ticket := tickets[id]
		if ticket != nil {
			result = append(result, *ticket)
		}
	}
	return result
}

func IsGateStaff(_ realm, eventID string, wallet string) bool {
	return gateStaff[eventID+"|"+wallet]
}

func Render(path string) string {
	if path == "events.json" {
		return renderEventsJSON()
	}
	if len(path) >= 15 && path[:15] == "organizer.json/" {
		return renderOrganizerEventsJSON(path[15:])
	}
	if len(path) >= 16 && path[:16] == "statistics.json/" {
		event := events[path[16:]]
		if event == nil {
			return "{\"error\":\"event not found\"}"
		}
		return renderEventStatsJSON(event)
	}
	if len(path) >= 13 && path[:13] == "tickets.json/" {
		return renderOwnerTicketsJSON(path[13:])
	}
	if len(path) >= 12 && path[:12] == "ticket.json/" {
		ticket := tickets[path[12:]]
		if ticket == nil {
			return "{\"error\":\"ticket not found\"}"
		}
		return renderTicketJSON(ticket)
	}
	if len(path) >= 11 && path[:11] == "event.json/" {
		event := events[path[11:]]
		if event == nil {
			return "{\"error\":\"event not found\"}"
		}
		return renderEventJSON(event)
	}
	if path != "" && path != "/" {
		event := events[path]
		if event == nil {
			return "Event not found."
		}
		return "# " + event.Name + "\n\n" +
			event.Description + "\n\n" +
			"- Venue: " + event.Venue + "\n" +
			"- Capacity: " + strconv.Itoa(event.TicketCount) + "/" + strconv.Itoa(event.Capacity)
	}

	var output = "# TavernPass\n\nOne ticket. One owner. One entry.\n\n"
	for _, eventID := range eventOrder {
		event := events[eventID]
		if event != nil && event.Active {
			output += "- [" + event.Name + "](/" + event.ID + "): " +
				strconv.Itoa(event.TicketCount) + "/" + strconv.Itoa(event.Capacity) + " tickets\n"
		}
	}
	return output
}

func renderEventsJSON() string {
	output := "["
	first := true
	for _, eventID := range eventOrder {
		event := events[eventID]
		if event == nil || !event.Active {
			continue
		}
		if !first {
			output += ","
		}
		output += renderEventJSON(event)
		first = false
	}
	return output + "]"
}

func renderOrganizerEventsJSON(wallet string) string {
	output := "["
	first := true
	for _, eventID := range eventOrder {
		event := events[eventID]
		if event == nil || event.Organizer != wallet {
			continue
		}
		if !first {
			output += ","
		}
		output += renderEventJSON(event)
		first = false
	}
	return output + "]"
}

func renderEventStatsJSON(event *Event) string {
	valid := 0
	used := 0
	cancelled := 0
	for _, ticket := range tickets {
		if ticket == nil || ticket.EventID != event.ID {
			continue
		}
		switch ticket.Status {
		case TicketValid:
			valid++
		case TicketUsed:
			used++
		case TicketCancelled:
			cancelled++
		}
	}
	return "{\"eventId\":" + jsonString(event.ID) +
		",\"capacity\":" + strconv.Itoa(event.Capacity) +
		",\"issued\":" + strconv.Itoa(event.TicketCount) +
		",\"remaining\":" + strconv.Itoa(event.Capacity-event.TicketCount) +
		",\"valid\":" + strconv.Itoa(valid) +
		",\"used\":" + strconv.Itoa(used) +
		",\"cancelled\":" + strconv.Itoa(cancelled) + "}"
}

func renderOwnerTicketsJSON(wallet string) string {
	output := "["
	first := true
	for _, ticketID := range ticketIDsByOwner[wallet] {
		ticket := tickets[ticketID]
		if ticket == nil {
			continue
		}
		if !first {
			output += ","
		}
		output += renderTicketJSON(ticket)
		first = false
	}
	return output + "]"
}

func renderTicketJSON(ticket *Ticket) string {
	return "{\"id\":" + jsonString(ticket.ID) +
		",\"eventId\":" + jsonString(ticket.EventID) +
		",\"owner\":" + jsonString(ticket.Owner) +
		",\"status\":" + jsonString(ticket.Status) +
		",\"issuedAt\":" + strconv.FormatInt(ticket.IssuedAt, 10) +
		",\"checkedInAt\":" + strconv.FormatInt(ticket.CheckedInAt, 10) + "}"
}

func renderEventJSON(event *Event) string {
	return "{\"id\":" + jsonString(event.ID) +
		",\"name\":" + jsonString(event.Name) +
		",\"description\":" + jsonString(event.Description) +
		",\"organizer\":" + jsonString(event.Organizer) +
		",\"venue\":" + jsonString(event.Venue) +
		",\"startAt\":" + strconv.FormatInt(event.StartAt, 10) +
		",\"endAt\":" + strconv.FormatInt(event.EndAt, 10) +
		",\"capacity\":" + strconv.Itoa(event.Capacity) +
		",\"ticketCount\":" + strconv.Itoa(event.TicketCount) +
        ",\"active\":" + strconv.FormatBool(event.Active) + "}"
}

func jsonString(value string) string {
	output := "\""
	for index := 0; index < len(value); index++ {
		character := value[index]
		switch character {
		case '"':
			output += "\\\""
		case '\\':
			output += "\\\\"
		case '\n':
			output += "\\n"
		case '\r':
			output += "\\r"
		case '\t':
			output += "\\t"
		default:
			if character < 32 {
				output += "\\u00" + string(hexDigit(character>>4)) + string(hexDigit(character&15))
			} else {
				output += value[index:index+1]
			}
		}
	}
	return output + "\""
}

func hexDigit(value byte) byte {
	if value < 10 {
		return '0' + value
	}
	return 'a' + value - 10
}
func requireOrganizerEvent(eventID string) *Event {
	event := events[eventID]
	if event == nil {
		panic("event not found")
	}
	if event.Organizer != unsafe.OriginCaller().String() {
		panic("only the event organizer can manage this event")
	}
	return event
}






