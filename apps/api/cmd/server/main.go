package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"tavernpass/apps/api/internal/chain"
	"tavernpass/apps/api/internal/httpapi"
)

func main() {
	gin.SetMode(gin.ReleaseMode)
	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery(), cors())

	rpcURL := os.Getenv("GNO_RPC_URL")
	if rpcURL == "" {
		rpcURL = "https://rpc.onyx.testnets.gno.land:443"
	}
	reader := chain.NewReader(rpcURL, os.Getenv("GNO_REALM_PATH"))
	httpapi.NewHandler(reader).Register(router)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("TavernPass API listening on :%s", port)
	if err := router.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}

func cors() gin.HandlerFunc {
	allowedOrigin := os.Getenv("APP_URL")
	if allowedOrigin == "" {
		allowedOrigin = "http://localhost:3000"
	}
	return func(c *gin.Context) {
		if c.GetHeader("Origin") == allowedOrigin {
			c.Header("Access-Control-Allow-Origin", allowedOrigin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
			c.Header("Access-Control-Allow-Headers", "Content-Type")
		}
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	}
}
