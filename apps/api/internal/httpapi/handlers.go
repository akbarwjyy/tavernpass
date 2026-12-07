package httpapi

import (
	"encoding/json"
	"net/http"
	"regexp"

	"github.com/gin-gonic/gin"
	"tavernpass/apps/api/internal/chain"
)

type Handler struct {
	reader *chain.Reader
}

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

var safeEventID = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,120}$`)
var safeTicketID = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,180}$`)
var safeWallet = regexp.MustCompile(`^[a-zA-Z0-9]{8,100}$`)

type EventStatistics struct {
	EventID   string
	Capacity  int
	Issued    int
	Remaining int
	Valid     int
	Used      int
	Cancelled int
}

func NewHandler(reader *chain.Reader) *Handler {
	return &Handler{reader: reader}
}

func (h *Handler) Register(router *gin.Engine) {
	router.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

	api := router.Group("/api/v1")
	api.GET("/events", h.listEvents)
	api.GET("/events/:id", h.getEvent)
	api.GET("/organizers/:wallet/events", h.listOrganizerEvents)
	api.GET("/events/:id/statistics", h.getEventStatistics)
	api.GET("/wallets/:wallet/tickets", h.listOwnerTickets)
	api.GET("/tickets/:id", h.getTicket)
	api.POST("/checkin/scan", h.scanTicket)
}

func (h *Handler) listOwnerTickets(c *gin.Context) {
	wallet := c.Param("wallet")
	if !safeWallet.MatchString(wallet) {
		writeError(c, http.StatusBadRequest, "INVALID_WALLET", "Provide a valid Gno wallet address.")
		return
	}
	output, err := h.reader.Render(c.Request.Context(), "tickets.json/"+wallet)
	if err != nil {
		writeError(c, http.StatusServiceUnavailable, "BLOCKCHAIN_UNAVAILABLE", err.Error())
		return
	}
	var tickets []Ticket
	if err := json.Unmarshal([]byte(output), &tickets); err != nil {
		writeError(c, http.StatusBadGateway, "INVALID_REALM_RESPONSE", "The realm returned an invalid ticket list.")
		return
	}
	data := make([]gin.H, 0, len(tickets))
	for _, ticket := range tickets {
		data = append(data, ticket.toJSON())
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": data})
}

func (h *Handler) listOrganizerEvents(c *gin.Context) {
	wallet := c.Param("wallet")
	if !safeWallet.MatchString(wallet) {
		writeError(c, http.StatusBadRequest, "INVALID_WALLET", "Provide a valid Gno wallet address.")
		return
	}
	output, err := h.reader.Render(c.Request.Context(), "organizer.json/"+wallet)
	if err != nil {
		writeError(c, http.StatusServiceUnavailable, "BLOCKCHAIN_UNAVAILABLE", err.Error())
		return
	}
	var events []Event
	if err := json.Unmarshal([]byte(output), &events); err != nil {
		writeError(c, http.StatusBadGateway, "INVALID_REALM_RESPONSE", "The realm returned an invalid organizer event list.")
		return
	}
	data := make([]gin.H, 0, len(events))
	for _, event := range events {
		data = append(data, event.toJSON())
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": data})
}

func (h *Handler) getEventStatistics(c *gin.Context) {
	eventID := c.Param("id")
	if !safeEventID.MatchString(eventID) {
		writeError(c, http.StatusBadRequest, "INVALID_EVENT_ID", "The event ID contains unsupported characters.")
		return
	}
	output, err := h.reader.Render(c.Request.Context(), "statistics.json/"+eventID)
	if err != nil {
		writeError(c, http.StatusServiceUnavailable, "BLOCKCHAIN_UNAVAILABLE", err.Error())
		return
	}
	var statistics EventStatistics
	if err := json.Unmarshal([]byte(output), &statistics); err != nil || statistics.EventID == "" {
		writeError(c, http.StatusNotFound, "EVENT_NOT_FOUND", "Statistics for this event could not be found on Gno.land.")
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"eventId":   statistics.EventID,
			"capacity":  statistics.Capacity,
			"issued":    statistics.Issued,
			"remaining": statistics.Remaining,
			"valid":     statistics.Valid,
			"used":      statistics.Used,
			"cancelled": statistics.Cancelled,
		},
	})
}

func (h *Handler) listEvents(c *gin.Context) {
	output, err := h.reader.Render(c.Request.Context(), "events.json")
	if err != nil {
		writeError(c, http.StatusServiceUnavailable, "BLOCKCHAIN_UNAVAILABLE", err.Error())
		return
	}

	var events []Event
	if err := json.Unmarshal([]byte(output), &events); err != nil {
		writeError(c, http.StatusBadGateway, "INVALID_REALM_RESPONSE", "The realm returned an invalid event list.")
		return
	}
	data := make([]gin.H, 0, len(events))
	for _, event := range events {
		data = append(data, event.toJSON())
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": data})
}

func (h *Handler) getEvent(c *gin.Context) {
	eventID := c.Param("id")
	if !safeEventID.MatchString(eventID) {
		writeError(c, http.StatusBadRequest, "INVALID_EVENT_ID", "The event ID contains unsupported characters.")
		return
	}

	output, err := h.reader.Render(c.Request.Context(), "event.json/"+eventID)
	if err != nil {
		writeError(c, http.StatusServiceUnavailable, "BLOCKCHAIN_UNAVAILABLE", err.Error())
		return
	}

	var event Event
	if err := json.Unmarshal([]byte(output), &event); err != nil || event.ID == "" {
		writeError(c, http.StatusNotFound, "EVENT_NOT_FOUND", "This event could not be found on Gno.land.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"success": true, "data": event.toJSON()})
}

func (h *Handler) getTicket(c *gin.Context) {
	ticketID := c.Param("id")
	if !safeTicketID.MatchString(ticketID) {
		writeError(c, http.StatusBadRequest, "INVALID_TICKET_ID", "The ticket ID contains unsupported characters.")
		return
	}
	ticket, event, status, message := h.readTicket(c, ticketID)
	if status != 0 {
		writeError(c, status, "TICKET_NOT_FOUND", message)
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"ticket": ticket.toJSON(),
			"event":  event.toJSON(),
		},
	})
}

func (h *Handler) scanTicket(c *gin.Context) {
	var request struct {
		TicketID string
		EventID  string
	}
	if err := c.ShouldBindJSON(&request); err != nil || !safeTicketID.MatchString(request.TicketID) {
		writeError(c, http.StatusBadRequest, "INVALID_TICKET_ID", "Provide a valid ticket reference.")
		return
	}
	ticket, event, status, message := h.readTicket(c, request.TicketID)
	if status != 0 {
		writeError(c, status, "TICKET_NOT_FOUND", message)
		return
	}
	if request.EventID != "" && request.EventID != ticket.EventID {
		writeError(c, http.StatusConflict, "EVENT_MISMATCH", "The QR event reference does not match this ticket.")
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"data": gin.H{
			"ticket":               ticket.toJSON(),
			"event":                event.toJSON(),
			"checkInRequiresOwner": ticket.Status == "VALID",
		},
	})
}

func (h *Handler) readTicket(c *gin.Context, ticketID string) (Ticket, Event, int, string) {
	ticketOutput, err := h.reader.Render(c.Request.Context(), "ticket.json/"+ticketID)
	if err != nil {
		return Ticket{}, Event{}, http.StatusServiceUnavailable, err.Error()
	}
	var ticket Ticket
	if err := json.Unmarshal([]byte(ticketOutput), &ticket); err != nil || ticket.ID == "" {
		return Ticket{}, Event{}, http.StatusNotFound, "This ticket could not be found on Gno.land."
	}
	eventOutput, err := h.reader.Render(c.Request.Context(), "event.json/"+ticket.EventID)
	if err != nil {
		return Ticket{}, Event{}, http.StatusServiceUnavailable, err.Error()
	}
	var event Event
	if err := json.Unmarshal([]byte(eventOutput), &event); err != nil || event.ID == "" {
		return Ticket{}, Event{}, http.StatusBadGateway, "The ticket event could not be read from Gno.land."
	}
	return ticket, event, 0, ""
}

func (event Event) toJSON() gin.H {
	return gin.H{
		"id":          event.ID,
		"name":        event.Name,
		"description": event.Description,
		"organizer":   event.Organizer,
		"venue":       event.Venue,
		"startAt":     event.StartAt,
		"endAt":       event.EndAt,
		"capacity":    event.Capacity,
		"ticketCount": event.TicketCount,
		"active":      event.Active,
	}
}

func (ticket Ticket) toJSON() gin.H {
	return gin.H{
		"id":          ticket.ID,
		"eventId":     ticket.EventID,
		"owner":       ticket.Owner,
		"status":      ticket.Status,
		"issuedAt":    ticket.IssuedAt,
		"checkedInAt": ticket.CheckedInAt,
	}
}

func writeError(c *gin.Context, status int, code, message string) {
	c.JSON(status, gin.H{
		"success": false,
		"error": gin.H{
			"code":    code,
			"message": message,
		},
	})
}
