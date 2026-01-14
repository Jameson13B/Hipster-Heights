import { useState } from "react"
import { LobbyClient } from "boardgame.io/client"

const lobbyClient = new LobbyClient({ server: "http://localhost:8000" })

export const Lobby = ({ setPlayerID }) => {
  const [role, setRole] = useState(null)

  const handleCreateGame = () => {
    lobbyClient
      .createMatch("Hipster Heights", {
        numPlayers: 2,
        unlisted: true,
      })
      .then((match) => {
        console.log(match)
        setPlayerID(0)
      })
  }

  const handleJoinGame = () => {
    lobbyClient.joinGame()
    setPlayerID(1)
  }

  if (role === "master") {
    return (
      <>
        <h1>Hipster Heights</h1>
        <label htmlFor="numPlayers">Number of Players</label>
        <input type="text" placeholder="Number of Players" id="numPlayers" />
        <button onClick={handleCreateGame}>Create Game</button>
      </>
    )
  } else if (role === "player") {
    return (
      <>
        <h1>Hipster Heights</h1>
        <label htmlFor="matchID">Match ID</label>
        <input type="text" placeholder="Match ID" id="matchID" />
        <button onClick={handleJoinGame}>Join Game</button>
      </>
    )
  }
  return (
    <>
      <h1>Hipster Heights</h1>
      <button onClick={() => setRole("master")}>Create Game</button>
      <button onClick={() => setRole("player")}>Join Game</button>
    </>
  )
}
