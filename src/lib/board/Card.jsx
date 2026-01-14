import { COLORS, CARD_TYPES } from "../consts"
import styles from "./card.module.css"

const COLOR_MAP = {
  [COLORS.BROWN]: "#8B4513",
  [COLORS.LIGHT_BLUE]: "#87CEEB",
  [COLORS.PINK]: "#FFC0CB",
  [COLORS.ORANGE]: "#FFA500",
  [COLORS.RED]: "#FF0000",
  [COLORS.YELLOW]: "#FFD700",
  [COLORS.GREEN]: "#008000",
  [COLORS.DARK_BLUE]: "#00008B",
  [COLORS.UTILITY]: "#D3D3D3",
  [COLORS.RAILROAD]: "#000000",
}

export const Card = ({ card, hidden, small = false }) => {
  if (hidden) {
    return (
      <div
        style={{
          width: small ? "50px" : "80px",
          height: small ? "75px" : "110px",
          backgroundColor: "#333",
          border: "1px solid #fff",
          borderRadius: "4px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          fontSize: small ? "20px" : "28px",
          fontWeight: "bold",
        }}
      >
        <span style={{ transform: "rotate(-45deg)" }}>H</span>
        <span style={{ transform: "rotate(45deg)" }}>H</span>
      </div>
    )
  }

  if (!card) return null

  const bgColorMap = {
    PURPLE: "#9370DB",
    TAN: "#F5DEB3",
    GREEN: "#98FB98",
    BLUE: "#87CEEB",
    RED: "#FF0000",
    YELLOW: "#FFD700",
    PINK: "#FFC0CB",
    BROWN: "#8B4513",
    GOLD: "#FFFACD",
  }

  if (card.type === CARD_TYPES.ACTION) {
    return (
      <div
        className={small ? styles.smallCard : styles.bigCard}
        style={{ backgroundColor: card.cardColor, color: "black" }}
      >
        <div className={styles.valueMark}>
          {`$${card.value}`}
          <span style={{ fontSize: "7px" }}>M</span>
        </div>
        <p className={styles.actionLabel}>Action Card</p>
        <p className={styles.actionName}>{card.name}</p>
        <p className={styles.actionDescription}>{card.description}</p>
      </div>
    )
  }
  if (card.type === CARD_TYPES.RENT) {
    return (
      <div
        className={styles.bigCard}
        style={{ backgroundColor: bgColorMap.TAN, color: "black" }}
      >
        <div className={styles.valueMark}>
          {`$${card.value}`}
          <span style={{ fontSize: "7px" }}>M</span>
        </div>
        <p className={styles.actionLabel}>Action Card</p>
        <div
          className={styles.rentCircle}
          style={{
            background:
              card.colors && card.colors.length === 2
                ? `linear-gradient(90deg, ${
                    card.colors[0].toUpperCase() || "#fff"
                  } 50%, ${card.colors[1].toUpperCase() || "#fff"} 50%)`
                : card.colors && card.colors.length === 10
                ? `linear-gradient(90deg, ${card.colors
                    .map(
                      (color, idx) =>
                        `${color.toUpperCase() || "#fff"} ${Math.floor(
                          (idx / card.colors.length) * 100
                        )}%, ${color.toUpperCase() || "#fff"} ${Math.floor(
                          ((idx + 1) / card.colors.length) * 100
                        )}%`
                    )
                    .join(", ")})`
                : undefined,
          }}
        >
          <div
            className={styles.rentText}
            style={{ background: bgColorMap.TAN }}
          >
            RENT
          </div>
        </div>
        <p className={styles.actionDescription}>{card.description}</p>
      </div>
    )
  }
  if (card.type === CARD_TYPES.MONEY) {
    return (
      <div
        className={small ? styles.smallCard : styles.bigCard}
        style={{ backgroundColor: card.cardColor, color: "black" }}
      >
        <div className={styles.valueMark}>
          {`$${card.value}`}
          <span style={{ fontSize: "7px" }}>M</span>
        </div>
        <div
          className={small ? styles.moneyCircleSmall : styles.moneyCircleBig}
        >
          {`$${card.value}`}
          <span style={{ fontSize: small ? "0.5rem" : "0.75rem" }}>M</span>
        </div>
      </div>
    )
  }
  if (card.type === CARD_TYPES.PROPERTY) {
    let background = "#fff"
    if (card.color) {
      background = card.color
    } else if (card.colors && card.colors.length > 1) {
      background = `linear-gradient(55deg, ${card.colors
        .map((color, i) => {
          const start = (i / card.colors.length) * 100
          const end = ((i + 1) / card.colors.length) * 100
          return `${color?.toUpperCase() || "#fff"} ${start}%, ${
            color?.toUpperCase() || "#fff"
          } ${end}%`
        })
        .join(", ")})`
    }

    return (
      <div
        className={small ? styles.smallCard : styles.bigCard}
        style={{
          background,
          color: "black",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          style={{
            width: "96%",
            height: "96%",
            borderRadius: "3px",
            backgroundColor: "white",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {card.value && (
            <div className={styles.valueMark}>
              {`$${card.value}`}
              <span style={{ fontSize: "7px" }}>M</span>
            </div>
          )}
          <p className={styles.actionName} style={{ fontSize: "8px" }}>
            {card.name}
          </p>
          <div style={{ fontSize: "8px", fontWeight: "bold" }}>
            {`Rent:$${card.rent[0]}`}
            <span style={{ fontSize: "6px" }}>M</span>
          </div>
          {card.rent.map((rent, idx) => (
            <p key={idx} style={{ margin: 0, fontSize: "8px" }}>{`${
              idx + 1
            }x $${rent}M`}</p>
          ))}
        </div>
      </div>
    )
  }

  const getBackgroundColor = () => {
    if (card.color) {
      if (Array.isArray(card.color)) {
        // Multi-colored wildcards - gradient?
        // Simple fallback for now: first color or a mixed look
        return COLOR_MAP[card.color[0]] || "#fff"
      }
      return COLOR_MAP[card.color] || "#fff"
    }
    if (card.type === CARD_TYPES.MONEY) return "#e0e0e0" // Money color
    if (card.type === CARD_TYPES.ACTION) return "#f0f8ff" // Action color
    if (card.type === CARD_TYPES.RENT) return "#ffe4e1" // Rent color
    return "#fff"
  }

  const bg = getBackgroundColor()
  const mainColor = Array.isArray(card.color) ? card.color[0] : card.color
  const textColor = [
    COLORS.DARK_BLUE,
    COLORS.RAILROAD,
    COLORS.BROWN,
    COLORS.GREEN,
    COLORS.RED,
  ].includes(mainColor)
    ? "#fff"
    : "#000"

  return (
    <div
      className={small ? styles.smallCard : styles.bigCard}
      style={{ backgroundColor: bg, color: textColor }}
    >
      <div style={{ fontWeight: "bold", lineHeight: "1.1" }}>{card.name}</div>
      <div style={{ alignSelf: "flex-end", fontWeight: "bold" }}>
        {card.value ? `$${card.value}M` : ""}
      </div>
    </div>
  )
}
