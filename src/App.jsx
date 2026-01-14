import { useState } from "react"

import HHGClient from "./lib/Client"
import { Lobby } from "./lib/lobby/Lobby"

function App() {
  const [playerID, setPlayerID] = useState(null)

  // if (!playerID) {
  //   return <Lobby setPlayerID={setPlayerID} />
  // }

  return (
    <>
      <HHGClient playerID={0} />
    </>
  )
}

export default App
