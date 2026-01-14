import { CARD_TYPES } from "./consts"
import { INVALID_MOVE } from "boardgame.io/core"
import { curPlayer } from "./gameUtils"
import { actionUtils } from "./actionUtils"

const checkMovesLimit = (ctx) => {
  if (ctx.numMoves >= 3) return true
  return false
}

const addToBank = ({ G, ctx }, cardIndex) => {
  if (checkMovesLimit(ctx)) return INVALID_MOVE

  const player = G.players.find(curPlayer(ctx))
  const card = player.hand.splice(cardIndex, 1)[0]

  if (card.type !== CARD_TYPES.MONEY && card.type !== CARD_TYPES.PROPERTY) {
    player.hand.splice(cardIndex, 0, card)
    return INVALID_MOVE
  }

  G.players = G.players.map((p) =>
    p.id === player.id ? { ...p, bank: [card, ...p.bank] } : p
  )
}

const buildProperty = ({ G, ctx }, cardIndex) => {
  if (checkMovesLimit(ctx)) return INVALID_MOVE

  const player = G.players.find(curPlayer(ctx))
  const card = player.hand.splice(cardIndex, 1)[0]

  if (card.type !== CARD_TYPES.PROPERTY) {
    player.hand.push(card)
    return INVALID_MOVE
  }

  G.players = G.players.map((p) =>
    p.id === player.id
      ? {
          ...player,
          properties: {
            ...p.properties,
            [card.color]: [card, ...p.properties[card.color]],
          },
        }
      : p
  )
}

const justSayNo = ({ G, events }) => {
  const { type, actionId } = G.discardPile[0]
  // If the last move was an action card related to property swap, undo it
  if (type === CARD_TYPES.ACTION && actionId.includes("deal")) {
    events.undo()
  }

  return G
}

const playActionCard = (
  { G, ctx, events },
  {
    cardI, // ALL
    color = null, // addHotel, addHouse, dealBreaker, forcedDeal, slyDeal
    targetPlayerID = null, // dealBreaker, debtCollectors, forcedDeal, slyDeal, chargeRent
    targetI = null, // forcedDeal, slyDeal
    ownColor = null, // forcedDeal
    ownIndex = null, // forcedDeal
    doubleCardI = null, // chargeRent
  }
) => {
  if (checkMovesLimit(ctx)) return INVALID_MOVE

  const player = G.players.find(curPlayer(ctx))
  const playerHandCopy = [...player.hand]
  const card = playerHandCopy[cardI]
  const doubleCard = doubleCardI
    ? playerHandCopy.splice(doubleCardI, 1)[0]
    : null

  if (![CARD_TYPES.ACTION, CARD_TYPES.RENT].includes(card.type)) {
    playerHandCopy.splice(cardI, 0, card)
    if (doubleCard) {
      playerHandCopy.splice(doubleCardI, 0, doubleCard)
    }
    player.hand = playerHandCopy
    return INVALID_MOVE
  }

  switch (card.actionId) {
    case "addHotel":
      return actionUtils[card.actionId]({ G, ctx }, { color, index: cardI })
    case "addHouse":
      return actionUtils[card.actionId]({ G, ctx }, { color, index: cardI })
    case "dealBreaker":
      return actionUtils[card.actionId](
        { G, ctx, events },
        { targetPlayerID, color, index: cardI }
      )
    case "debtCollectors":
      return actionUtils[card.actionId](
        { G, ctx, events },
        cardI,
        targetPlayerID
      )
    case "forcedDeal":
      return actionUtils[card.actionId](
        { G, ctx, events },
        {
          index: cardI,
          targetPlayerID,
          color,
          targetIndex: targetI,
          ownColor,
          ownIndex,
        }
      )
    case "itsMyBirthday":
      return actionUtils[card.actionId]({ G, ctx, events }, cardI)
    case "passGo":
      return actionUtils[card.actionId]({ G, ctx }, cardI)
    case "slyDeal":
      return actionUtils[card.actionId](
        { G, ctx, events },
        { index: cardI, targetPlayerID, color, targetIndex: targetI }
      )
    case "chargeRent":
      return actionUtils[card.actionId](
        { G, ctx, events },
        cardI,
        targetPlayerID,
        doubleCardI,
        color // Pass color
      )
  }
}

const processPayment = (
  { G, ctx, events, playerID },
  { paymentMethods = {}, targetPlayerID }
) => {
  // Use playerID to identify the payer (the one executing the move)
  // In the context of responding to an action, the payer is the one whose turn it ISN'T usually.
  const payerID =
    playerID !== undefined
      ? Number(playerID)
      : ctx.playerID !== undefined
      ? Number(ctx.playerID)
      : Number(ctx.currentPlayer)

  console.log(
    `processPayment: Payer ${payerID} paying Target ${targetPlayerID}`
  )

  const player = G.players.find((p) => p.id === payerID)
  const targetPlayer = G.players.find((p) => p.id === targetPlayerID)

  if (!player || !targetPlayer) {
    console.error("Invalid player or target in processPayment")
    return INVALID_MOVE
  }

  const bankIndices = paymentMethods.bank || []
  const propertyPayments = paymentMethods.properties || []

  // Calculate total value of payment
  let totalValuePayed = 0
  bankIndices.forEach((idx) => {
    if (player.bank[idx]) {
      totalValuePayed += player.bank[idx].value
    }
  })
  propertyPayments.forEach((p) => {
    if (player.properties[p.color] && player.properties[p.color][p.index]) {
      totalValuePayed += player.properties[p.color][p.index].value
    }
  })

  // Calculate total assets of player
  let totalAssets = 0
  player.bank.forEach((c) => {
    totalAssets += c.value
  })
  Object.values(player.properties).forEach((cards) =>
    cards.forEach((c) => (totalAssets += c.value))
  )

  const requiredAmount = G.paymentRequest || 0

  if (totalValuePayed < requiredAmount && totalValuePayed < totalAssets) {
    console.log(
      "Payment validation failed:",
      totalValuePayed,
      requiredAmount,
      totalAssets
    )
    return INVALID_MOVE
  }

  console.log("Processing payment", paymentMethods)

  // 1. Process Bank Payments
  // Sort descending to splice correctly
  const sortedBankIndices = [...bankIndices].sort((a, b) => b - a)

  const bankCardsToTransfer = []
  sortedBankIndices.forEach((idx) => {
    if (player.bank[idx]) {
      bankCardsToTransfer.push(player.bank.splice(idx, 1)[0])
    }
  })

  // 2. Process Property Payments
  // Group by color to handle indices correctly
  const propertiesByColor = {}
  propertyPayments.forEach((p) => {
    if (!propertiesByColor[p.color]) propertiesByColor[p.color] = []
    propertiesByColor[p.color].push(p.index)
  })

  // Transfer Logic
  Object.keys(propertiesByColor).forEach((color) => {
    propertiesByColor[color]
      .sort((a, b) => b - a)
      .forEach((idx) => {
        if (player.properties[color] && player.properties[color][idx]) {
          const card = player.properties[color].splice(idx, 1)[0]
          // Add to target player
          if (!targetPlayer.properties[color])
            targetPlayer.properties[color] = []
          targetPlayer.properties[color].push(card)
        }
      })
  })

  // 3. Transfer Bank Cards
  targetPlayer.bank = [...targetPlayer.bank, ...bankCardsToTransfer]

  // End stage for the paying player
  if (events) events.endStage()
}

const checkEndTurn = ({ G, ctx, events }) => {
  const player = G.players.find(curPlayer(ctx))
  console.log("checkEndTurn", player.hand.length)
  if (player.hand.length > 7) {
    console.log("setStage clearExcess")
    events.setStage("clearExcess")
  } else {
    events.endTurn()
  }
}

const discardExcess = ({ G, ctx, events }, cardIndices) => {
  const player = G.players.find(curPlayer(ctx))

  const discardedCards = []
  cardIndices.forEach((index) => {
    discardedCards.push(player.hand.splice(index, 1)[0])
  })

  G.discardPile = [...discardedCards, ...G.discardPile]

  if (player.hand.length <= 7) {
    events.endStage()
    events.endTurn()
  }
}

/**
 * MOVE UTILS
 */
export const moveUtils = {
  addToBank,
  buildProperty,
  justSayNo,
  playActionCard,
  processPayment,
  discardExcess,
  checkEndTurn,
}
