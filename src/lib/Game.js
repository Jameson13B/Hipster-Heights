import { gameUtils } from "./gameUtils"
import { moveUtils } from "./moveUtils"

const allow1MoveOnly = { minMoves: 1, maxMoves: 1 }

export const HipsterHeights = {
  setup: gameUtils.setupGame,

  turn: {
    order: gameUtils.masterTurnOrderOverride(),
    onBegin: gameUtils.draw2Cards,
    // onMove: gameUtils.setStageToRespondToAction, // Removed to avoid overriding checkEndTurn stages
    stages: {
      respondToAction: {
        moves: {
          justSayNo: moveUtils.justSayNo,
          processPayment: moveUtils.processPayment,
        },
        ...allow1MoveOnly,
      },
      clearExcess: {
        moves: { discardExcess: moveUtils.discardExcess },
        onBegin: () => console.log("clearExcess onBegin"),
        ...allow1MoveOnly,
      },
    },
  },

  moves: {
    /**
     * Add a card to the bank
     * @param {number} cardIndex The index of the card in the player's hand to add to the bank
     */
    addToBank: moveUtils.addToBank,
    /**
     * Build a property
     * @param {number} cardIndex The index of the card in the player's hand to build a property from
     */
    buildProperty: moveUtils.buildProperty,
    /**
     * Play an action card
     * @param {number} cardIndex The index of the action card in the player's hand to play
     * @param {string} [color] The color of the property to target(addHotel, addHouse, dealBreaker, forcedDeal, slyDeal)
     * @param {number} [targetPlayerID] The ID of the player to target(dealBreaker, debtCollectors, forcedDeal, slyDeal, chargeRent)
     * @param {number} [targetIndex] The index of the property to target(forcedDeal, slyDeal)
     * @param {string} [ownColor] The color of the player's property to target(forcedDeal)
     * @param {number} [ownIndex] The index of the player's property to target(forcedDeal)
     * @param {number} [doubleCardIndex] The index of the double card to play(chargeRent)
     */
    playActionCard: moveUtils.playActionCard,

    checkEndTurn: moveUtils.checkEndTurn,
  },
}
