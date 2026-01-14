import { Client } from "boardgame.io/react"
import { HipsterHeights } from "./Game"
import { HHBoard } from "./Board"

const HHGClient = Client({
  name: "Hipster Heights",
  game: HipsterHeights,
  board: HHBoard,
  numPlayers: 5, // TODO: Remove this after testing
})

export default HHGClient
