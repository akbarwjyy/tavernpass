package chain

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type Reader struct {
	rpcURL    string
	realmPath string
	client    *http.Client
}

func NewReader(rpcURL, realmPath string) *Reader {
	return &Reader{
		rpcURL:    strings.TrimRight(rpcURL, "/"),
		realmPath: strings.TrimSpace(realmPath),
		client:    &http.Client{Timeout: 10 * time.Second},
	}
}

func (r *Reader) Render(ctx context.Context, path string) (string, error) {
	if r.rpcURL == "" || r.realmPath == "" {
		return "", fmt.Errorf("Gno RPC or realm path is not configured")
	}

	queryData := r.realmPath + ":" + path
	requestBody := map[string]any{
		"jsonrpc": "2.0",
		"id":      1,
		"method":  "abci_query",
		"params": map[string]any{
			"path": "vm/qrender",
			"data": []byte(queryData),
		},
	}
	encoded, err := json.Marshal(requestBody)
	if err != nil {
		return "", fmt.Errorf("encode Gno query: %w", err)
	}

	request, err := http.NewRequestWithContext(ctx, http.MethodPost, r.rpcURL, bytes.NewReader(encoded))
	if err != nil {
		return "", fmt.Errorf("create Gno request: %w", err)
	}
	request.Header.Set("Content-Type", "application/json")

	response, err := r.client.Do(request)
	if err != nil {
		return "", fmt.Errorf("Gno RPC request failed: %w", err)
	}
	defer response.Body.Close()

	if response.StatusCode < 200 || response.StatusCode >= 300 {
		return "", fmt.Errorf("Gno RPC returned HTTP %d", response.StatusCode)
	}

	var decoded struct {
		Result struct {
			Response struct {
				ResponseBase struct {
					Data  []byte
					Error any
					Log   string
				}
			}
		}
		Error *struct {
			Message string
		}
	}
	if err := json.NewDecoder(response.Body).Decode(&decoded); err != nil {
		return "", fmt.Errorf("decode Gno RPC response: %w", err)
	}
	if decoded.Error != nil {
		return "", fmt.Errorf("Gno RPC error: %s", decoded.Error.Message)
	}
	if decoded.Result.Response.ResponseBase.Error != nil {
		return "", fmt.Errorf("Gno query failed: %v", decoded.Result.Response.ResponseBase.Error)
	}
	if len(decoded.Result.Response.ResponseBase.Data) == 0 {
		return "", fmt.Errorf("Gno query returned no data")
	}

	return string(decoded.Result.Response.ResponseBase.Data), nil
}
