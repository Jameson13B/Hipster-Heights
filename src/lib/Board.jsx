import React from "react"
import { MasterBoard } from "./board/MasterBoard"
import { PlayerBoard } from "./board/PlayerBoard"

export const HHBoard = (props) => {
  // If playerID is "0" (string from props) or 0 (number), they are Master
  const isMaster = String(props.playerID) === "0"

  return isMaster ? <MasterBoard {...props} /> : <PlayerBoard {...props} />
}
