import { Card } from "./Card"

export const MasterBoard = ({ G }) => {
  // Players 1, 2, 3... (Player 0 is Master and ignored for board layout)
  const activePlayers = G.players.filter((p) => p.id !== 0)
  const numPlayers = activePlayers.length

  // Radius for player positioning (distance from center)
  // 30" screen is roughly 60-70cm wide. 350px radius might be tight if the viewport is small.
  // We'll use a relative unit or keep it fixed but ensure the container scales.
  // For a 1080p projection, 350px is reasonable (700px diameter + card sizes).
  const RADIUS = 320

  // Start at Bottom (180 degrees)
  // For 3 players: 180, 300 (-60), 60?
  // 360 / 3 = 120.
  // 180, 180+120=300 (-60), 300+120=420 (60).
  // Yes, that covers Bottom, Top-Left, Top-Right approx.
  const startAngle = 180

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100dvh",
        overflow: "hidden",
        color: "#fff",
      }}
    >
      {/* Central Area: Draw & Discard */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          display: "flex",
          gap: "20px",
          alignItems: "center",
          zIndex: 10,
          fontFamily: "Neutraface Text",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              marginBottom: "5px",
              fontSize: "16px",
              fontWeight: "bold",
            }}
          >
            + ({G.drawPile.length})
          </div>
          <Card hidden />
          <div
            style={{
              paddingBottom: "5px",
              fontSize: "16px",
              fontWeight: "bold",
              transform: "rotate(180deg)",
            }}
          >
            + ({G.drawPile.length})
          </div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              marginBottom: "5px",
              fontSize: "16px",
              fontWeight: "bold",
            }}
          >
            -
          </div>
          {G.discardPile.length > 0 ? (
            <Card card={G.discardPile[0]} />
          ) : (
            <div
              style={{
                width: "80px",
                height: "110px",
                border: "2px dashed #666",
                borderRadius: "4px",
              }}
            />
          )}
          <div
            style={{
              paddingBottom: "5px",
              fontSize: "16px",
              fontWeight: "bold",
              transform: "rotate(180deg)",
            }}
          >
            -
          </div>
        </div>
      </div>

      {/* Player Zones */}
      {activePlayers.map((player, i) => {
        const angle = startAngle + i * (360 / numPlayers)

        return (
          <div
            key={player.id}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              // Rotate to position, move out by RADIUS, then rotate 180 to face inward/outward correctly
              // We want "facing out" for the player at that position.
              // Logic check:
              // - Bottom Player (180deg): rotate(180) -> translate(0, -R) [Bottom] -> rotate(180) [Upright]. Correct.
              // - Top Player (0deg): rotate(0) -> translate(0, -R) [Top] -> rotate(180) [Upside Down]. Correct.
              transform: `rotate(${angle}deg) translate(0, -${RADIUS}px) rotate(180deg)`,
              transformOrigin: "center center",
              width: "0px", // Wrapper has 0 size to center rotation
              height: "0px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {/* Inner Content - Rotated to face OUT */}
            <div
              style={{
                minWidth: "400px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <h2
                style={{
                  margin: "0 0 10px 0",
                  fontSize: "36px",
                  textTransform: "uppercase",
                  opacity: 0.5,
                  color: "darkslategray",
                  position: "absolute",
                  top: "-150px",
                  textAlign: "center",
                  width: "300px",
                  fontFamily: "Neutraface Text",
                }}
              >
                Hipster Heights
              </h2>
              <h3
                style={{
                  margin: "0 0 10px 0",
                  backgroundColor: "#333",
                  padding: "8px 24px",
                  borderRadius: "16px",
                  fontSize: "20px",
                  fontFamily: "Neutraface Text",
                  fontWeight: "bold",
                }}
              >
                {player.name || `Player ${player.id}`}
              </h3>

              <div
                style={{
                  display: "flex",
                  gap: player.bank.length > 0 ? "10px" : "0",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                {/* Bank */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontSize: "16px",
                      marginBottom: "8px",
                      fontWeight: "bold",
                      fontFamily: "Neutraface Text",
                    }}
                  >
                    Bank (${player.bank.reduce((sum, c) => sum + c.value, 0)}M)
                  </span>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {[...player.bank]
                      .sort((a, b) => b.value - a.value)
                      .map((card, idx) => (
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
                </div>

                {/* Properties */}
                <div
                  style={{
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  {Object.entries(player.properties).map(([color, cards]) => {
                    if (cards.length === 0) return null
                    return (
                      <div
                        key={color}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px", // Stack cards vertically
                          }}
                        >
                          {cards.map((card, idx) => (
                            <div
                              key={idx}
                              style={{
                                marginTop: idx > 0 ? "-60px" : "0", // Overlap effect
                                zIndex: idx,
                              }}
                            >
                              <Card card={card} small />
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
