import { CARD_TYPES, CARDS, DEFAULT_PLAYER_STATE } from "./consts"

export const curPlayer = (ctx) => (p) => p.id === Number(ctx.currentPlayer)

export const getOpponents = (ctx) => {
  const players = {}
  for (let i = 1; i < ctx.numPlayers; i++) {
    if (i !== Number(ctx.currentPlayer)) {
      players[i] = "respondToAction"
    }
  }
  return players
}

// Draw 2 cards for the current player
const draw2Cards = ({ G, ctx }) => {
  const cards = G.drawPile.splice(0, 2)

  G.players = G.players.map((p) =>
    p.id === Number(ctx.currentPlayer)
      ? { ...p, hand: [...cards, ...p.hand] }
      : p
  )
}

// Custom turn order to skip player 0 (Master)
const masterTurnOrderOverride = () => ({
  first: () => 1,
  next: ({ ctx }) => {
    const nextPos = (ctx.playOrderPos + 1) % ctx.numPlayers
    // If next player is 0, skip to the one after
    if (ctx.playOrder[nextPos] === "0") {
      return (nextPos + 1) % ctx.numPlayers
    }
    return nextPos
  },
})

// Allows the player to respond to an action card that was played
const setStageToRespondToAction = ({ G, events, ctx }) => {
  const lastCard = G.discardPile[0]
  if (
    lastCard &&
    [CARD_TYPES.ACTION, CARD_TYPES.RENT].includes(lastCard.type)
  ) {
    const singleCards = [
      "Debt Collectors",
      "Any Rent",
      "Deal Breaker",
      "Forced Deal",
      "Sly Deal",
      "Double the Rent",
    ]
    singleCards.includes(lastCard.name)
      ? events.setActivePlayers({ value: { 0: "respondToAction" } })
      : events.setActivePlayers({ value: getOpponents(ctx) })
  }

  return G
}

// Setup the game
const setupGame = ({ ctx, random }) => {
  // Shuffle the cards
  const drawPile = random.Shuffle(random.Shuffle(CARDS))
  const players = []

  // Create players and deal 5 cards to each
  for (let id = 0; id < ctx.numPlayers; id++) {
    players.push({
      id: Number(id),
      ...(id === 0
        ? { name: "Master" }
        : { hand: drawPile.splice(0, 5), ...DEFAULT_PLAYER_STATE }),
    })
  }

  return { drawPile, discardPile: [], players }
}

/**
 * GAME UTILS
 */
export const gameUtils = {
  draw2Cards,
  masterTurnOrderOverride,
  setStageToRespondToAction,
  setupGame,
}
