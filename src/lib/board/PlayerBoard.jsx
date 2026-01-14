import { Card } from "./Card"
import { useState } from "react"
import { CARD_TYPES } from "../consts"

export const PlayerBoard = ({ playerID, G, ctx, moves }) => {
  const player = G.players.find((p) => p.id === Number(playerID))
  const isMyTurn = playerID === ctx.currentPlayer
  const isActive = ctx.activePlayers?.[playerID]

  const [selectedCardIndex, setSelectedCardIndex] = useState(null)

  // Modal States
  const [targetMode, setTargetMode] = useState(null) // 'PLAYER', 'PROPERTY', 'OWN_PROPERTY'
  const [actionCardIndex, setActionCardIndex] = useState(null)
  const [targetPlayerId, setTargetPlayerId] = useState(null)
  const [targetProperty, setTargetProperty] = useState(null) // { color, index }

  // Payment State
  const [paymentSelection, setPaymentSelection] = useState({
    bank: [], // indices
    properties: [], // { color, index } (unique ID needed? color+index is fine if we sort)
  })

  const [discardIndices, setDiscardIndices] = useState([])

  if (!player) return <div>Player not found</div>

  const handleCardClick = (index) => {
    // If in discard mode, toggle selection
    if (isActive === "clearExcess") {
      setDiscardIndices((prev) =>
        prev.includes(index)
          ? prev.filter((i) => i !== index)
          : [...prev, index]
      )
      return
    }

    // Normal play mode
    if (selectedCardIndex === index) {
      setSelectedCardIndex(null)
    } else {
      setSelectedCardIndex(index)
    }
  }

  const handleAddToBank = () => {
    if (selectedCardIndex !== null) {
      moves.addToBank(selectedCardIndex)
      setSelectedCardIndex(null)
    }
  }

  const handleBuildProperty = () => {
    if (selectedCardIndex !== null) {
      moves.buildProperty(selectedCardIndex)
      setSelectedCardIndex(null)
    }
  }

  const handlePlayAction = () => {
    if (selectedCardIndex === null) return

    const card = player.hand[selectedCardIndex]

    // Check for complex cards
    const complexIds = [
      "dealBreaker",
      "forcedDeal",
      "slyDeal",
      "debtCollectors",
      "chargeRent",
    ]

    if (complexIds.includes(card.actionId)) {
      setActionCardIndex(selectedCardIndex)
      if (card.actionId === "chargeRent") {
        setTargetMode("RENT_COLOR")
      } else {
        setTargetMode("PLAYER")
      }
      return
    }

    // Simple play
    moves.playActionCard({ cardI: selectedCardIndex })
    setSelectedCardIndex(null)
  }

  // --- Targeting Logic ---

  const handleSelectTargetPlayer = (pid) => {
    setTargetPlayerId(pid)
    const card = player.hand[actionCardIndex]

    if (card.actionId === "debtCollectors") {
      // These only need a player
      moves.playActionCard({
        cardI: actionCardIndex,
        targetPlayerID: pid,
      })
      resetTargeting()
    } else if (card.actionId === "chargeRent") {
      // If single rent card, need to know color first?
      // Actually, target for rent is usually ALL players or ONE player (if Any Rent).
      // If "Any Rent", we target one player. If standard Rent, we target ALL (handled by server).
      // But we first need to pick the color we are charging rent on!
      // So targeting logic for rent: 1. Pick Color (from card options), 2. If Any Rent, Pick Player.
      // We are in 'PLAYER' mode here.
      // If Any Rent card -> Pick Player -> Then Pick Color? Or Pick Color -> Then Pick Player.
      // Let's assume we picked color first (RENT_COLOR mode).

      // If we are here, it means we selected a player. This is for 'Any Rent'.
      moves.playActionCard({
        cardI: actionCardIndex,
        targetPlayerID: pid,
        color: targetProperty?.color, // We stored color in targetProperty temporarily?
      })
      resetTargeting()
    } else if (card.actionId === "dealBreaker") {
      // Needs a set (color)
      setTargetMode("PROPERTY_SET")
    } else if (card.actionId === "slyDeal") {
      // Needs a specific property
      setTargetMode("PROPERTY")
    } else if (card.actionId === "forcedDeal") {
      // Needs target property AND own property
      setTargetMode("PROPERTY")
    }
  }

  const handleSelectTargetProperty = (color, index) => {
    setTargetProperty({ color, index })
    const card = player.hand[actionCardIndex]

    if (card.actionId === "dealBreaker") {
      moves.playActionCard({
        cardI: actionCardIndex,
        targetPlayerID: targetPlayerId,
        color: color,
      })
      resetTargeting()
    } else if (card.actionId === "slyDeal") {
      moves.playActionCard({
        cardI: actionCardIndex,
        targetPlayerID: targetPlayerId,
        color: color,
        targetI: index,
      })
      resetTargeting()
    } else if (card.actionId === "forcedDeal") {
      setTargetMode("OWN_PROPERTY")
    }
  }

  const handleSelectOwnProperty = (color, index) => {
    const card = player.hand[actionCardIndex]

    if (card.actionId === "forcedDeal") {
      moves.playActionCard({
        cardI: actionCardIndex,
        targetPlayerID: targetPlayerId,
        color: targetProperty.color,
        targetI: targetProperty.index,
        ownColor: color,
        ownIndex: index,
      })
      resetTargeting()
    }
  }

  const resetTargeting = () => {
    setTargetMode(null)
    setActionCardIndex(null)
    setTargetPlayerId(null)
    setTargetProperty(null)
    setSelectedCardIndex(null)
  }

  // --- Payment Logic ---

  const togglePaymentBank = (index) => {
    setPaymentSelection((prev) => {
      const bank = prev.bank.includes(index)
        ? prev.bank.filter((i) => i !== index)
        : [...prev.bank, index]
      return { ...prev, bank }
    })
  }

  const togglePaymentProperty = (color, index) => {
    setPaymentSelection((prev) => {
      const exists = prev.properties.some(
        (p) => p.color === color && p.index === index
      )
      const properties = exists
        ? prev.properties.filter(
            (p) => !(p.color === color && p.index === index)
          )
        : [...prev.properties, { color, index }]
      return { ...prev, properties }
    })
  }

  const handlePay = () => {
    moves.processPayment({
      paymentMethods: paymentSelection,
      targetPlayerID: Number(ctx.currentPlayer), // Paying the current turn player
    })
    setPaymentSelection({ bank: [], properties: [] })
  }

  // --- Discard Logic ---

  const handleDiscard = () => {
    moves.discardExcess(discardIndices)
    setDiscardIndices([])
  }

  const selectedCard =
    selectedCardIndex !== null ? player.hand[selectedCardIndex] : null

  return (
    <div
      style={{
        padding: "6px",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#222",
        color: "#fff",
        userSelect: "none",
        position: "relative",
      }}
    >
      {/* Target Selection Modal */}
      {targetMode && (
        <div style={modalStyle}>
          <h3>Select Target</h3>
          {targetMode === "RENT_COLOR" && (
            <div>
              <h4>Select Color to Charge Rent</h4>
              <div style={{ display: "flex", gap: "10px" }}>
                {player.hand[actionCardIndex].colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      const card = player.hand[actionCardIndex]
                      // If it's "Any Rent" (value > 1 usually or explicit name), we need to target a player next
                      // Any Rent value is 3. Standard Rent is 1.
                      // Or check card name "Any Rent"
                      if (card.name === "Any Rent") {
                        setTargetProperty({ color }) // Store color temporarily
                        setTargetMode("PLAYER")
                      } else {
                        // Standard Rent - Charge All
                        moves.playActionCard({
                          cardI: actionCardIndex,
                          color: color,
                        })
                        resetTargeting()
                      }
                    }}
                    style={{
                      ...buttonStyle,
                      backgroundColor: color === "railroad" ? "black" : color,
                      color: ["yellow", "white", "pink", "orange"].includes(
                        color
                      )
                        ? "black"
                        : "white",
                      border: "1px solid #fff",
                    }}
                  >
                    {color.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}

          {targetMode === "PLAYER" && (
            <div style={{ display: "flex", gap: "10px" }}>
              {G.players
                .filter((p) => p.id !== player.id && p.id !== 0)
                .map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectTargetPlayer(p.id)}
                    style={buttonStyle}
                  >
                    Player {p.id}
                  </button>
                ))}
            </div>
          )}

          {(targetMode === "PROPERTY" || targetMode === "PROPERTY_SET") &&
            targetPlayerId !== null && (
              <div>
                <h4>Select Property from Player {targetPlayerId}</h4>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {Object.entries(
                    G.players.find((p) => p.id === targetPlayerId).properties
                  ).map(([color, cards]) =>
                    cards.map((card, idx) => (
                      <div
                        key={`${color}-${idx}`}
                        onClick={() => handleSelectTargetProperty(color, idx)}
                        style={{ cursor: "pointer" }}
                      >
                        <Card card={card} small />
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          {targetMode === "OWN_PROPERTY" && (
            <div>
              <h4>Select Your Property to Swap</h4>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {Object.entries(player.properties).map(([color, cards]) =>
                  cards.map((card, idx) => (
                    <div
                      key={`${color}-${idx}`}
                      onClick={() => handleSelectOwnProperty(color, idx)}
                      style={{ cursor: "pointer" }}
                    >
                      <Card card={card} small />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <button
            onClick={resetTargeting}
            style={{ marginTop: "20px", background: "red" }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Payment Modal */}
      {isActive === "respondToAction" && (
        <div style={modalStyle}>
          {console.log("Player: ", player)}
          <h3 style={{ margin: "0px" }}>Payment Required!</h3>
          <p style={{ margin: "0" }}>
            You need to pay Player {ctx.currentPlayer} ${G.paymentRequest}M.
          </p>
          <p style={{ margin: "0px" }}>Select cards to pay:</p>

          <div
            style={{
              maxHeight: "60vh",
              overflow: "auto",
              width: "100%",
              display: "flex",
              gap: "20px",
            }}
          >
            {/* Bank */}
            <div style={{ flex: 1 }}>
              <h4>Bank</h4>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                {[...player.bank]
                  .map((card, i) => ({ ...card, originalIndex: i }))
                  .sort((a, b) => b.value - a.value)
                  .map((cardWithIndex, i) => (
                    <div
                      key={`bank-${i}`}
                      onClick={() =>
                        togglePaymentBank(cardWithIndex.originalIndex)
                      }
                      style={{
                        cursor: "pointer",
                        border: paymentSelection.bank.includes(
                          cardWithIndex.originalIndex
                        )
                          ? "2px solid green"
                          : "none",
                        transform: paymentSelection.bank.includes(
                          cardWithIndex.originalIndex
                        )
                          ? "scale(0.95)"
                          : "none",
                      }}
                    >
                      <Card card={cardWithIndex} small />
                    </div>
                  ))}
              </div>

              {/* Properties */}
              <div style={{ flex: 1 }}>
                <h4>Properties</h4>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                  {Object.entries(player.properties).map(([color, cards]) =>
                    cards.map((card, idx) => (
                      <div
                        key={`prop-${color}-${idx}`}
                        onClick={() => togglePaymentProperty(color, idx)}
                        style={{
                          cursor: "pointer",
                          border: paymentSelection.properties.some(
                            (p) => p.color === color && p.index === idx
                          )
                            ? "2px solid green"
                            : "none",
                          transform: paymentSelection.properties.some(
                            (p) => p.color === color && p.index === idx
                          )
                            ? "scale(0.95)"
                            : "none",
                        }}
                      >
                        <Card card={card} small />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
              <button
                onClick={() => {
                  console.log("Pay Selected Clicked")
                  handlePay()
                }}
                style={buttonStyle}
              >
                Pay Selected (
                {paymentSelection.bank.length +
                  paymentSelection.properties.length}
                )
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discard Modal */}
      {isActive === "clearExcess" && (
        <div style={modalStyle}>
          <h3>Discard Excess Cards</h3>
          <p>You have {player.hand.length} cards. Limit is 7.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
            {player.hand.map((card, i) => (
              <div
                key={i}
                onClick={() => handleCardClick(i)}
                style={{
                  border: discardIndices.includes(i) ? "2px solid red" : "none",
                  opacity: discardIndices.includes(i) ? 0.6 : 1,
                  cursor: "pointer",
                }}
              >
                <Card card={card} small />
              </div>
            ))}
          </div>
          <button
            onClick={handleDiscard}
            disabled={player.hand.length - discardIndices.length > 7}
            style={{ ...buttonStyle, marginTop: "20px" }}
          >
            Confirm Discard ({player.hand.length - discardIndices.length}{" "}
            remaining)
          </button>
        </div>
      )}

      {/* Header: Turn Indicator & Stats */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
          padding: "4px",
          backgroundColor: isMyTurn ? "#4caf50" : "#333",
          borderRadius: "4px",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1rem" }}>
          {isMyTurn ? "Your Turn!" : `Waiting for Player ${ctx.currentPlayer}`}
        </h2>

        {isMyTurn && (
          <button
            onClick={() => moves.checkEndTurn()}
            style={{
              padding: "4px 8px",
              background: "red",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            End Turn
          </button>
        )}

        <span style={{ fontSize: "0.8rem", color: "#fff" }}>
          {isMyTurn && `Moves: ${ctx.numMoves}/3 | `}Hand: {player.hand?.length}{" "}
          | Bank: ${player.bank.reduce((sum, c) => sum + c.value, 0)}M
        </span>
      </div>

      {/* Main Game Area Split */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          overflow: "hidden",
        }}
      >
        {/* Top Half: Bank & Properties */}
        <div
          style={{ flex: 1, display: "flex", gap: "10px", overflow: "hidden" }}
        >
          {/* Bank Zone */}
          <div
            style={{
              width: "120px",
              backgroundColor: "#333",
              borderRadius: "8px",
              padding: "8px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <h4 style={{ margin: "0 0 4px 0", fontSize: "0.9rem" }}>Bank</h4>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: "100%",
                overflowY: "auto",
              }}
            >
              {[...player.bank]
                .sort((a, b) => b.value - a.value)
                .map((card, i) => (
                  <div
                    key={i}
                    style={{ marginTop: i > 0 ? "-60px" : "0", zIndex: i }}
                  >
                    <Card card={card} small />
                  </div>
                ))}
              {player.bank.length === 0 && (
                <span style={{ fontSize: "0.8rem", color: "#666" }}>Empty</span>
              )}
            </div>
          </div>

          {/* Properties Zone */}
          <div
            style={{
              flex: 1,
              backgroundColor: "#333",
              borderRadius: "8px",
              padding: "8px",
              overflowX: "auto",
            }}
          >
            <h4 style={{ margin: "0 0 4px 0", fontSize: "0.9rem" }}>
              Properties
            </h4>
            <div style={{ display: "flex", gap: "15px" }}>
              {Object.entries(player.properties).map(([color, cards]) => {
                if (cards.length === 0) return null
                return (
                  <div
                    key={color}
                    style={{ display: "flex", flexDirection: "column" }}
                  >
                    {cards.map((card, idx) => (
                      <div
                        key={idx}
                        style={{
                          marginTop: idx > 0 ? "-60px" : "0",
                          zIndex: idx,
                        }}
                      >
                        <Card card={card} small />
                      </div>
                    ))}
                  </div>
                )
              })}
              {Object.values(player.properties).every(
                (c) => c.length === 0
              ) && (
                <span style={{ fontSize: "0.8rem", color: "#666" }}>
                  No Properties
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Area: Hand & Controls */}
        <div
          style={{
            height: "140px",
            display: "flex",
            gap: "10px",
            backgroundColor: "#2a2a2a",
            borderRadius: "8px",
            padding: "0 8px",
            alignItems: "center",
          }}
        >
          {/* Hand */}
          <div
            style={{
              flex: 1,
              height: "100%",
              display: "flex",
              gap: "4px",
              overflowX: "auto",
              alignItems: "center",
              paddingRight: "4px",
            }}
          >
            {player.hand.map((card, i) => (
              <div
                key={i}
                onClick={() => handleCardClick(i)}
                style={{
                  flexShrink: 0,
                  transform:
                    selectedCardIndex === i ? "translateY(-7px)" : "none",
                  transition: "transform 0.2s",
                  cursor: "pointer",
                  border: selectedCardIndex === i ? "2px solid #fff" : "none",
                  borderRadius: "6px",
                }}
              >
                <Card card={card} />
              </div>
            ))}
            {player.hand.length === 0 && (
              <span style={{ margin: "auto", color: "#666" }}>Empty Hand</span>
            )}
          </div>

          {/* Controls (Action Buttons) */}
          <div
            style={{
              width: "100px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {selectedCard && isMyTurn ? (
              <>
                {(selectedCard.type === CARD_TYPES.MONEY ||
                  selectedCard.type === CARD_TYPES.ACTION ||
                  selectedCard.type === CARD_TYPES.RENT) && (
                  <button
                    onClick={handleAddToBank}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#2196f3",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
                    Bank
                  </button>
                )}
                {selectedCard.type === CARD_TYPES.PROPERTY && (
                  <button
                    onClick={handleBuildProperty}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#ff9800",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
                    Build
                  </button>
                )}
                {(selectedCard.type === CARD_TYPES.ACTION ||
                  selectedCard.type === CARD_TYPES.RENT) && (
                  <button
                    onClick={handlePlayAction}
                    style={{
                      padding: "8px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#f44336",
                      color: "white",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
                    Play
                  </button>
                )}
              </>
            ) : (
              isMyTurn && (
                <button
                  disabled
                  style={{
                    padding: "8px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#444",
                    color: "#888",
                    fontSize: "0.8rem",
                  }}
                >
                  Select Card
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  backgroundColor: "#333",
  padding: "20px",
  borderRadius: "10px",
  border: "2px solid #fff",
  zIndex: 100,
  minWidth: "60vw",
  maxWidth: "90vw",
  width: "fit-content",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "10px",
  maxHeight: "80vh",
  overflowY: "auto",
  boxShadow: "0 0 100px rgba(0,0,0,0.8)",
}

const buttonStyle = {
  padding: "8px 16px",
  borderRadius: "8px",
  border: "none",
  background: "#2196f3",
  color: "white",
  fontWeight: "bold",
  cursor: "pointer",
}
