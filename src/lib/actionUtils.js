import { CARD_TYPES } from "./consts"
import { curPlayer, getOpponents } from "./gameUtils"
import { INVALID_MOVE } from "boardgame.io/core"

export const addHotel = ({ G, ctx }, { color, index }) => {
  const player = G.players.find((p) => p.id === Number(ctx.currentPlayer))
  const hotelCard = player.hand[index]
  const isFullSet =
    player.properties[color].length ===
    player.properties[color][0].completeSet + 1
  const hasHouse = player.properties[color].some(
    (p) => p.type === CARD_TYPES.HOUSE
  )

  if (
    !hotelCard ||
    hotelCard.type !== CARD_TYPES.HOTEL ||
    (!isFullSet && !hasHouse)
  ) {
    return INVALID_MOVE
  }

  G.players = G.players.map((p) =>
    p.id === Number(ctx.currentPlayer)
      ? {
          ...p,
          properties: {
            ...p.properties,
            [color]: [hotelCard, ...p.properties[color]],
          },
        }
      : p
  )
}

export const addHouse = ({ G, ctx, playerID }, { color, index }) => {
  const pid = playerID || Number(ctx.currentPlayer)
  const player = G.players.find((p) => p.id === pid)
  const houseCard = player.hand[index]
  const isFullSet =
    player.properties[color].length === player.properties[color][0].completeSet

  if (!houseCard || houseCard.type !== CARD_TYPES.HOUSE || !isFullSet) {
    return INVALID_MOVE
  }

  G.players = G.players.map((p) =>
    p.id === pid
      ? {
          ...p,
          properties: {
            ...p.properties,
            [color]: [...p.properties[color], houseCard],
          },
        }
      : p
  )
}

export const chargeRent = (
  { G, ctx, events },
  playedCardIndex,
  targetPlayerID,
  doubleCardIndex = null,
  color = null
) => {
  const player = G.players[Number(ctx.currentPlayer)]
  const playerHandCopy = [...player.hand]
  const playedCard = playerHandCopy.splice(playedCardIndex, 1)[0]

  if (doubleCardIndex) {
    const doubleCard = playerHandCopy.splice(doubleCardIndex, 1)[0]
    G.discardPile.splice(0, 0, doubleCard, playedCard)
  } else {
    G.discardPile.splice(0, 0, playedCard)
  }

  player.hand = playerHandCopy

  // Calculate Rent
  // Rent depends on how many properties of 'color' the player has
  // And if they have a House/Hotel (which adds value)
  // Assuming basic rent rules: count cards in property set -> lookup value on card?
  // Cards have 'rent' array: [rent1, rent2, rent3, fullSetRent]
  // We need to find one property card of that color to get the rent values.
  const properties = player.properties[color] || []
  if (properties.length === 0 && !doubleCardIndex) {
    // Can't charge rent if you have no properties of that color!
    // (Unless double the rent applies? No, need base rent)
    // Actually, rule is you must have the property to charge rent.
    // If we allowed the move, we assume valid. But let's check.
    // Ideally validation should be in moveUtils or PlayerBoard.
    // For now, if 0 properties, rent is 0.
    G.paymentRequest = 0
  } else {
    // Find a property card to get rent table
    const propCard = properties.find((c) => c.rent) 
    // Note: House/Hotel don't have rent table usually, they add to it.
    // But we need the base property card.
    
    if (propCard) {
      const count = properties.filter(c => c.type === CARD_TYPES.PROPERTY || c.type === CARD_TYPES.WILDCARD).length
      // Rent index is count - 1 (1 card -> index 0)
      // Max rent is usually at complete set.
      // If count > completeSet, it's just complete set rent?
      // Actually complete set is defined on the card.
      const completeSetSize = propCard.completeSet
      const rentIndex = Math.min(count, completeSetSize) - 1
      let rentAmount = propCard.rent[rentIndex] || 0
      
      // Add House/Hotel
      const hasHouse = properties.some(c => c.type === CARD_TYPES.HOUSE)
      const hasHotel = properties.some(c => c.type === CARD_TYPES.HOTEL)
      
      if (hasHouse) rentAmount += 3
      if (hasHotel) rentAmount += 4
      
      // Double Rent
      if (doubleCardIndex) rentAmount *= 2
      
      G.paymentRequest = rentAmount
    } else {
       G.paymentRequest = 0
    }
  }

  if (targetPlayerID) {
    events.setActivePlayers({ value: { [targetPlayerID]: "respondToAction" } })
  } else {
    events.setActivePlayers({ value: getOpponents(ctx) })
  }
}

export const dealBreaker = (
  { G, ctx, events },
  { targetPlayerID, color, index }
) => {
  const playerID = Number(ctx.currentPlayer)
  const playedCard = G.players
    .find((p) => p.id === playerID)
    .hand.splice(index, 1)[0]
  const targetPlayer = G.players.find((p) => p.id === targetPlayerID)
  const targetProperties = targetPlayer.properties[color]

  if (!targetProperties.length) {
    return INVALID_MOVE
  }

  G.players = G.players.map((p) =>
    p.id === playerID
      ? {
          ...p,
          properties: {
            ...p.properties,
            [color]: [...p.properties[color], ...targetProperties],
          },
        }
      : p.id === targetPlayerID
      ? targetPlayer // Properties removed implicitly by reference? No, targetProperties is a reference to array in G? 
                     // Wait, targetProperties = targetPlayer.properties[color].
                     // In pure JS, this is a reference. But targetPlayer is from G.players.find.
                     // If we assign targetProperties to playerID properties, we move them?
                     // BUT we didn't remove them from targetPlayer!
                     // We need to clear them from targetPlayer.
      : p
  )
  
  // Clear properties from target (create new empty array)
  targetPlayer.properties[color] = []
  
  G.discardPile.unshift(playedCard)
  events.setActivePlayers({ value: { [targetPlayerID]: "respondToAction" } })
}

export const debtCollectors = (
  { G, ctx, events },
  cardIndex,
  targetPlayerID
) => {
  const player = G.players[Number(ctx.currentPlayer)]
  const playedCard = player.hand.splice(cardIndex, 1)[0]

  G.discardPile.unshift(playedCard)
  events.setActivePlayers({ value: { [targetPlayerID]: "respondToAction" } })
  G.paymentRequest = 5 // $5M for debt collector
}

export const forcedDeal = (
  { G, ctx, events },
  { index, targetPlayerID, color, targetIndex, ownColor, ownIndex }
) => {
  const playerID = Number(ctx.currentPlayer)
  const player = G.players.find((p) => p.id === playerID)
  const playedCard = player.hand.splice(index, 1)[0]
  const targetPlayer = G.players.find((p) => p.id === targetPlayerID)
  
  const ownProperty = player.properties[ownColor].splice(ownIndex, 1)[0]
  const targetProperty = targetPlayer.properties[color].splice(targetIndex, 1)[0]

  if (!ownProperty || !targetProperty) {
    return INVALID_MOVE
  }

  // Swap
  player.properties[color] = [targetProperty, ...player.properties[color]]
  targetPlayer.properties[ownColor] = [ownProperty, ...targetPlayer.properties[ownColor]]

  G.discardPile.unshift(playedCard)
  events.setActivePlayers({ value: { [targetPlayerID]: "respondToAction" } })
}

export const itsMyBirthday = ({ G, ctx, events }, cardIndex) => {
  const player = G.players[Number(ctx.currentPlayer)]
  const playedCard = player.hand.splice(cardIndex, 1)[0]

  G.discardPile.unshift(playedCard)
  events.setActivePlayers({ value: getOpponents(ctx) })

  G.paymentRequest = 2 // $2M for birthday
}

export const passGo = ({ G, ctx }, cardI) => {
  const player = G.players.find(curPlayer(ctx))
  const playedCard = player.hand.splice(cardI, 1)[0]
  console.log("playedCard", playedCard?.name)

  player.hand = [...G.drawPile.splice(0, 2), ...player.hand]

  G.discardPile.unshift(playedCard)
}

export const slyDeal = (
  { G, ctx, events },
  { index, targetPlayerID, color, targetIndex }
) => {
  const playerID = Number(ctx.currentPlayer)
  const targetPlayer = G.players.find((p) => p.id === targetPlayerID)
  const playedCard = G.players.find(curPlayer(ctx)).hand.splice(index, 1)[0]

  if (!targetPlayer) {
    return INVALID_MOVE
  }

  const newProperty = targetPlayer.properties[color].splice(targetIndex, 1)[0]

  G.players = G.players.map((p) =>
    p.id === playerID
      ? {
          ...p,
          properties: {
            ...p.properties,
            [color]: [newProperty, ...p.properties[color]],
          },
        }
      : p.id === targetPlayerID
      ? targetPlayer
      : p
  )
  G.discardPile.unshift(playedCard)
  events.setActivePlayers({ value: { [targetPlayerID]: "respondToAction" } })
}

/**
 * ACTION UTILS
 */
export const actionUtils = {
  addHotel,
  addHouse,
  chargeRent,
  dealBreaker,
  debtCollectors,
  forcedDeal,
  itsMyBirthday,
  passGo,
  slyDeal,
}

export default actionUtils
