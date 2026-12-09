import { useEffect, useRef, useState } from "react";

import { io } from "socket.io-client";

import './App.css'
const socket = io("https://bidpro.onrender.com")
socket.on("connect", () => {
  console.log("BidPro Socket Connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("Socket Connection Error:", error.message);
});
const teams = [
  'Chennai Super Kings',
  'Mumbai Indians',
  'Royal Challengers Bengaluru',
  'Kolkata Knight Riders',
  'Sunrisers Hyderabad',
  'Rajasthan Royals',
  'Punjab Kings',
  'Gujarat Titans'
]

const players = [
  { name: 'Virat Kohli', role: 'Batsman', basePrice: 2, value: 10 },
  { name: 'Rohit Sharma', role: 'Batsman', basePrice: 2, value: 9 },
  { name: 'Jasprit Bumrah', role: 'Bowler', basePrice: 2, value: 10 },
  { name: 'Ravindra Jadeja', role: 'All-Rounder', basePrice: 1.5, value: 9 },
  { name: 'Rishabh Pant', role: 'Wicket-Keeper', basePrice: 2, value: 9 },
  { name: 'Suryakumar Yadav', role: 'Batsman', basePrice: 2, value: 8 },
  { name: 'Hardik Pandya', role: 'All-Rounder', basePrice: 2, value: 9 },
  { name: 'Kuldeep Yadav', role: 'Bowler', basePrice: 1.5, value: 7 },
  { name: 'Shubman Gill', role: 'Batsman', basePrice: 2, value: 8 },
  { name: 'Rashid Khan', role: 'Bowler', basePrice: 2, value: 9 },
  { name: 'Sanju Samson', role: 'Wicket-Keeper', basePrice: 1.5, value: 8 },
  { name: 'Andre Russell', role: 'All-Rounder', basePrice: 2, value: 8 }
]
const teamLogos = {
  "Chennai Super Kings": "/team-logos/csk.png",
  "Mumbai Indians": "/team-logos/mi.png",
  "Royal Challengers Bengaluru": "/team-logos/rcb.png",
  "Kolkata Knight Riders": "/team-logos/kkr.png",
  "Sunrisers Hyderabad": "/team-logos/srh.png",
  "Rajasthan Royals": "/team-logos/rr.png",
  "Punjab Kings": "/team-logos/pbks.png",
  "Gujarat Titans": "/team-logos/gt.png"
};

function TeamDropdown({ selectedTeam, setSelectedTeam }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="team-dropdown">
      <button
        type="button"
        className="team-dropdown-button"
        onClick={() => setIsOpen(!isOpen)}
      >
        {selectedTeam ? (
          <>
            <img src={teamLogos[selectedTeam]} alt="" />
            <span>{selectedTeam}</span>
          </>
        ) : (
          <span>Choose a team</span>
        )}

        <span className="dropdown-arrow">
          {isOpen ? "▲" : "▼"}
        </span>
      </button>

      {isOpen && (
        <div className="team-dropdown-list">
          {teams.map((team) => (
            <button
              type="button"
              key={team}
              className={`team-option ${
                selectedTeam === team ? "selected" : ""
              }`}
              onClick={() => {
                setSelectedTeam(team);
                setIsOpen(false);
              }}
            >
              <img src={teamLogos[team]} alt="" />
              <span>{team}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const STARTING_PURSE = 125
const AI_SET_BUDGETS = {
  1: 35, // Marquee players
  2: 25, // Batters
  3: 25, // Bowlers
  4: 20, // All-rounders
  5: 10, // Wicket-keepers
  6: 10  // Emerging players
};
const BID_INCREMENT = 0.25
const BIDDING_TIME = 20
const MIN_SQUAD_SIZE = 20
const MAX_SQUAD_SIZE = 25
const MAX_FOREIGN_PLAYERS = 8

function App() {
 
  const [gameMode, setGameMode] = useState("")
  const [isMultiplayer, setIsMultiplayer] = useState(false)
  const [playerName, setPlayerName] = useState("")
const [roomCode, setRoomCode] = useState("")
const [roomMessage, setRoomMessage] = useState("")
const [roomPlayers, setRoomPlayers] = useState([])
const [inRoom, setInRoom] = useState(false)
const [isHost, setIsHost] = useState(false)
  const [started, setStarted] = useState(false)
  const [completed, setCompleted] = useState(false)
  const bidRequestInProgress = useRef(false);

  const [selectedTeam, setSelectedTeam] = useState('')

  const [playerIndex, setPlayerIndex] = useState(0)

  const [bid, setBid] = useState(0)
  const [currentBidder, setCurrentBidder] = useState('')

  const [purse, setPurse] = useState(STARTING_PURSE)
  const [teamStates, setTeamStates] = useState([])
   const [squad, setSquad] = useState([])
   const [gameSpeed, setGameSpeed] = useState(1);
   const [showTeamDropdown, setShowTeamDropdown] = useState(false);
  const currentTeamState = teamStates.find(
  (team) => team.name === selectedTeam
)

const displayedPurse = isMultiplayer
  ? (currentTeamState?.purse ?? STARTING_PURSE)
  : purse
  const currentTeamSquad = isMultiplayer
  ? (currentTeamState?.squad ?? [])
  : squad
  const [aiTeams, setAiTeams] = useState([])
   const displayedAiTeams = isMultiplayer
  ? teamStates.filter((team) => team.isAI)
  : aiTeams
  const [viewTeam, setViewTeam] = useState(null)
  const [showWinnerRanking, setShowWinnerRanking] = useState(false)

  const [auctionResults, setAuctionResults] = useState([])

  const [timeLeft, setTimeLeft] = useState(BIDDING_TIME)

  const [auctionStatus, setAuctionStatus] = useState('Bidding')
  const [auctionPlayers, setAuctionPlayers] = useState([])
  const faceoffSetPlayers = [1, 2, 3, 4, 5].map((set) => ({
  id: set,
  players: auctionPlayers.slice((set - 1) * 14, set * 14)
}));

  const [countdownStage, setCountdownStage] = useState(0)
  const [apiPlayers, setApiPlayers] = useState([])
  const [selectedAuctionSet, setSelectedAuctionSet] = useState(null)
  const [selectedFaceoffSet, setSelectedFaceoffSet] = useState(null);
  const [loadingPlayers, setLoadingPlayers] = useState(true)
  const [reAuctionPlayers, setReAuctionPlayers] = useState([])
const [reAuctionStarted, setReAuctionStarted] = useState(false)
const [skipRequested, setSkipRequested] = useState(false)


const bgmRef = useRef(null);
const [bgmOn, setBgmOn] = useState(true);

useEffect(() => {
  const audio = new Audio("/sounds/auction-bgm.mp3");
  audio.loop = true;
  audio.volume = 0.2;
  bgmRef.current = audio;

  return () => {
    audio.pause();
    bgmRef.current = null;
  };
}, []);

useEffect(() => {
  const audio = bgmRef.current;
  if (!audio) return;

  if (bgmOn) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
}, [bgmOn]);
 
function createRoom() {
  if (!selectedTeam) {
    setRoomMessage("Please select your team first.")
    return
  }

  setRoomMessage("Creating room...")

 socket.emit(
  "createRoom",
  selectedTeam,
  gameMode === "faceoff" ? "faceoff" : "friends",
  (response) => {
    console.log("Create room response:", response)

    if (response && response.success) {
      setIsMultiplayer(true)
      setRoomCode(response.roomCode)
      setRoomPlayers(response.players || [])
      setInRoom(true)
      setIsHost(true)
      setRoomMessage(`Room created! Code: ${response.roomCode}`)
    } else {
      setRoomMessage(
        response?.message || "Could not create room. Check the backend server."
      )
    }
  })
}



function joinRoom() {
  if (!selectedTeam || !roomCode.trim()) {
    setRoomMessage("Select your team and enter a room code.")
    return
  }

  socket.emit(
    "joinRoom",
    {
      roomCode: roomCode.trim().toUpperCase(),
      playerName: "Player"
    },
    (response) => {
      if (!response || !response.success) {
        setRoomMessage(
          response?.message || "Could not join room."
        )
        return
      }

      setRoomCode(response.roomCode)
      setRoomPlayers(response.players || [])
      setIsMultiplayer(true)
      setInRoom(true)
      setIsHost(false)
      setRoomMessage("Joined room successfully!")

      socket.emit(
        "selectTeam",
        {
          roomCode: response.roomCode,
          teamName: selectedTeam
        },
        (teamResponse) => {
          if (teamResponse?.success) {
            setRoomPlayers(teamResponse.players)
          } else {
            setRoomMessage(
              teamResponse?.message || "Could not select this team."
            )
          }
        }
      )
    }
  )
}



function calculateTeamScore(teamSquad, teamPurse) {
  const players = teamSquad.length;

  const quality = Math.min(
    40,
    teamSquad.reduce((total, p) => {
      const matches = Number(p.matches) || 0;
      const runs = Number(p.runs) || 0;
      const wickets = Number(p.wickets) || 0;

      let score = 0;

      if (p.role === "Bowler") {
        score = wickets / 15 + matches / 50;
      } else if (p.role === "All-Rounder") {
        score = runs / 750 + wickets / 15 + matches / 50;
      } else {
        score = runs / 500 + matches / 50;
      }

      return total + Math.min(5, score);
    }, 0) / Math.max(1, players) * 8
  );

  const completeness = Math.min(30, players / 25 * 30);

  const roles = {
    Batsman: 0,
    Bowler: 0,
    "All-Rounder": 0,
    "Wicket-Keeper": 0
  };

  teamSquad.forEach(p => {
    if (roles[p.role] !== undefined) roles[p.role]++;
  });

  const balance = Math.min(20,
    Math.min(roles.Batsman, 5) +
    Math.min(roles.Bowler, 5) +
    Math.min(roles["All-Rounder"], 2) * 2.5 +
    Math.min(roles["Wicket-Keeper"], 2) * 2.5
  );

  const spent = teamSquad.reduce(
    (total, p) => total + (Number(p.price) || 0), 0
  );

  const purseScore = spent === 0
    ? 0
    : Math.min(10, spent / 125 * 10);

  return {
    quality: Number(quality.toFixed(1)),
    completeness: Number(completeness.toFixed(1)),
    balance: Number(balance.toFixed(1)),
    purse: Number(purseScore.toFixed(1)),
    total: Number(
      (quality + completeness + balance + purseScore).toFixed(1)
    ),
    players,
    remainingPurse: Number(teamPurse.toFixed(2))
  };
}

 
const player = reAuctionStarted
  ? reAuctionPlayers[playerIndex]
  : auctionPlayers[playerIndex]

function getForeignPlayersCount(teamSquad) {
  return teamSquad.filter(
    (item) =>
      item.country &&
      item.country.toLowerCase() !== "india"
  ).length
}

function getPlayersNeeded(team) {
  const targetSize = getTargetSquadSize(team);

  return Math.max(
    0,
    targetSize - team.squad.length
  );
}


function getRoleNeeds(team) {
  const roleTargets = {
    "Batsman": 6,
    "Bowler": 7,
    "Wicket-Keeper": 3,
    "All-Rounder": 4
  };

  const roleCounts = team.squad.reduce((counts, item) => {
    counts[item.role] = (counts[item.role] || 0) + 1;
    return counts;
  }, {});

  return Object.fromEntries(
    Object.entries(roleTargets).map(([role, target]) => [
      role,
      Math.max(0, target - (roleCounts[role] || 0))
    ])
  );
}



function getPlayersRemaining() {

  const currentPlayers = reAuctionStarted
    ? reAuctionPlayers
    : auctionPlayers

  return currentPlayers.length - playerIndex - 1
}
function mustBuildSquad(team) {
  return team.squad.length < getTargetSquadSize(team);
}
function getTargetSquadSize(team) {
  if (team.targetSquadSize) {
    return team.targetSquadSize
  }

  return Math.floor(
    Math.random() * 6
  ) + 20
}
 

function getPlayerSet(player) {
  if (!player) return 6;

  return Number(player.auctionSet) || 6;
}


function getPlayersBySet(setNumber) {
  return apiPlayers.filter(
    (item) => getPlayerSet(item) === setNumber
  );
}

  useEffect(() => {
fetch('https://bidpro.onrender.com/api/players')
  .then(response => {
    if (!response.ok) {
      throw new Error("Failed to load players");
    }
    return response.json();
  })
  .then(data => {
    console.log("Backend response:", data);
    setApiPlayers(data.players || []);
    setBid(data.players?.[0]?.basePrice ?? 0);
    setLoadingPlayers(false);
  })
  .catch(error => {
    console.error("Player loading error:", error);
    setLoadingPlayers(false);
  });
}, [])
useEffect(() => {
  const handleRoomUpdated = (players) => {
    setRoomPlayers([...players])
  }

  socket.on("roomUpdated", handleRoomUpdated)

  return () => {
    socket.off("roomUpdated", handleRoomUpdated)
  }
}, [])


useEffect(() => {
  
const handleAuctionStarted = (data) => {
  const players = data?.players || []

  if (players.length === 0) {
    setRoomMessage("No IPL players received from server.")
    return
  }

  setApiPlayers(players)
  console.log("First player object:", players[0]);
console.log("Player fields:", Object.keys(players[0] || {}));

 console.log("First player received:", players[0]);
console.log(
  "Player sets:",
  players.map(player => player.auctionSet)
);
const orderedPlayers = [
  ...players.filter(player => getPlayerSet(player) === 1),
  ...players.filter(player => getPlayerSet(player) === 2),
  ...players.filter(player => getPlayerSet(player) === 3),
  ...players.filter(player => getPlayerSet(player) === 4),
  ...players.filter(player => getPlayerSet(player) === 5),
  ...players.filter(player => getPlayerSet(player) === 6)
];


  if (orderedPlayers.length === 0) {
    setRoomMessage("No players found in the auction sets.")
    return
  }
  console.log("API players:", apiPlayers.length)
console.log("Ordered players:", orderedPlayers.length)
console.log("First player:", orderedPlayers[0])

  setAuctionPlayers(orderedPlayers)
  setPlayerIndex(0)
  setBid(orderedPlayers[0]?.basePrice ?? 0)
  setCurrentBidder("")
  setTimeLeft(BIDDING_TIME)
  setAuctionStatus("Bidding")
  setCountdownStage(0)
  setInRoom(false)
  setStarted(true)
}
socket.on("auctionStarted", handleAuctionStarted)

  return () => {
    socket.off("auctionStarted", handleAuctionStarted)
  }
}, [apiPlayers, loadingPlayers])

useEffect(() => {
  
const handleAuctionState = (state) => {
  if (!state) return

  if (state.completed) {
    setCompleted(true)
    setStarted(false)
    setAuctionStatus("Auction Completed")
    return
  }

  if (state.playerIndex !== undefined) {
    setPlayerIndex(state.playerIndex)
  }

  if (state.currentPlayer) {
    setAuctionPlayers((previousPlayers) => {
      const updatedPlayers = [...previousPlayers]
      updatedPlayers[state.playerIndex] = state.currentPlayer
      return updatedPlayers
    })
  }

  if (state.bid !== undefined) {
    setBid(state.bid)
   
}
 if (state.teamStates) {
  setTeamStates(state.teamStates)
  }

  if (state.currentBidder !== undefined) {
    setCurrentBidder(state.currentBidder)
  }

  if (state.timeLeft !== undefined) {
    setTimeLeft(state.timeLeft)
  }

  if (state.auctionStatus !== undefined) {
    setAuctionStatus(state.auctionStatus)
  }

  if (state.countdownStage !== undefined) {
    setCountdownStage(state.countdownStage)
  }
}

  socket.on("auctionState", handleAuctionState)

  return () => {
    socket.off("auctionState", handleAuctionState)
  }
}, [])



 

  // Start the auction
 
function startGame() {
  if (!selectedTeam) {
    alert("Please select a team first!");
    return;
  }

  if (loadingPlayers || apiPlayers.length === 0) {
    alert("Players are still loading. Please wait!");
    return;
  }

  console.log("Total API players:", apiPlayers.length);
  console.log("First API player:", apiPlayers[0]);

 const orderedPlayers = [
  ...apiPlayers.filter(p => getPlayerSet(p) === 1),
  ...apiPlayers.filter(p => getPlayerSet(p) === 2),
  ...apiPlayers.filter(p => getPlayerSet(p) === 3),
  ...apiPlayers.filter(p => getPlayerSet(p) === 4),
  ...apiPlayers.filter(p => getPlayerSet(p) === 5),
  ...apiPlayers.filter(p => getPlayerSet(p) === 6)
];
  console.log("Ordered player count:", orderedPlayers.length);
  console.log("First auction player:", orderedPlayers[0]);

  if (orderedPlayers.length === 0) {
    alert("No players found in auction sets. Check auctionSet in players.json.");
    return;
  }

  setAuctionPlayers(orderedPlayers);
  setPlayerIndex(0);
  setBid(orderedPlayers[0].basePrice);
  setCurrentBidder("");
  setTimeLeft(BIDDING_TIME);
  setAuctionStatus("Bidding");
  setCountdownStage(0);

 const strategies = [
  "BALANCED",
  "BATTING",
  "BOWLING",
  "ALL_ROUNDER"
];

const opponents = teams
  .filter(team => team !== selectedTeam)
  .map(team => ({
    name: team,
    purse: STARTING_PURSE,
    squad: [],
    targetSquadSize: Math.floor(Math.random() * 6) + 20,
    strategy: strategies[
      Math.floor(Math.random() * strategies.length)
    ]
  }));

  setAiTeams(opponents);
  setStarted(true);
}


function getPlayerValueLimit(player) {
  const runs = Number(player.runs) || 0;
  const wickets = Number(player.wickets) || 0;
  const matches = Number(player.matches) || 0;
  const basePrice = Number(player.basePrice) || 0;

  let performanceScore = 0;

  if (player.role === "Batsman") {
    performanceScore = runs / 500 + matches / 100;
  } else if (player.role === "Bowler") {
    performanceScore = wickets / 25 + matches / 100;
  } else if (player.role === "All-Rounder") {
    performanceScore = runs / 1000 + wickets / 25 + matches / 100;
  } else if (player.role === "Wicket-Keeper") {
    performanceScore = runs / 500 + matches / 100;
  }

  performanceScore = Math.min(6, performanceScore);

  if (getPlayerSet(player) === 1) {
    return Math.min(
      23,
      Math.max(basePrice, 17 + performanceScore)
    );
  }

  return Math.min(
    19,
    Math.max(basePrice, 5 + performanceScore)
  );



return Math.max(
  basePrice,
  Math.min(19, Number(value.toFixed(2)))
);
}
function getRoleTarget(team, role) {
  const minimumTargets = {
  "Batsman": 6,
  "Bowler": 7,
  "All-Rounder": 4,
  "Wicket-Keeper": 3
};
return minimumTargets[role] || 0;


  const strategyBonus = {
    BALANCED: null,
    BATTING: "Batsman",
    BOWLING: "Bowler",
    ALL_ROUNDER: "All-Rounder"
  };

  const minimum = minimumTargets[role] || 0;

  return minimum + (
    strategyBonus[team.strategy] === role ? 2 : 0
  );
}

  // Calculate how much an AI team is willing to spend
 
function getAiMaximum(team) {
  // Maximum squad size reached
 if (team.squad.length >= getTargetSquadSize(team)) {
  return 0;
}
  if (
  player.country !== "India" &&
  getForeignPlayersCount(team.squad) >= MAX_FOREIGN_PLAYERS
) {
  return 0
}

  const playersNeeded = getPlayersNeeded(team);
  const playersRemaining = getPlayersRemaining();

  // Squad pressure
 let squadPressure = 0;

if (playersNeeded > playersRemaining) {
  squadPressure = 8;
} else if (playersNeeded === playersRemaining) {
  squadPressure = 6;
} else if (playersNeeded >= 10) {
  squadPressure = 5;
} else if (playersNeeded >= 5) {
  squadPressure = 3;
} else if (playersNeeded > 0) {
  squadPressure = 2;
}

  // Count players in the same role
const roleNeeds = getRoleNeeds(team);
const playersNeededForRole = roleNeeds[player.role] || 0;

  // 1. Calculate player performance
 let performanceScore = 0;

const runs = Number(player.runs) || 0;
const wickets = Number(player.wickets) || 0;
const matches = Number(player.matches) || 0;

if (player.role === 'Batsman' || player.role === 'Wicket-Keeper') {
  performanceScore = runs / 500 + matches / 100;
} else if (player.role === 'Bowler') {
  performanceScore = wickets / 25 + matches / 100;
} else if (player.role === 'All-Rounder') {
  performanceScore = runs / 1000 + wickets / 25 + matches / 100;
}

performanceScore = Math.min(6, Number(performanceScore.toFixed(2)));

  // 2. Identify player set and price limits
  
const playerSet = getPlayerSet(player);
console.log("Current player:", player?.name);
console.log("Player auctionSet:", player?.auctionSet);
console.log("Detected playerSet:", playerSet);



let minimumBid = player.basePrice;

let maximumBid = Math.min(
  getPlayerValueLimit(player),
  playerSet === 1 ? 23 : 19.75
);
  // 3. Add performance value
  maximumBid += performanceScore;

  // 4. Adjust according to team strategy and role requirements
const roleTarget = getRoleTarget(team, player.role);
const sameRolePlayers = team.squad.filter(
  (p) => p.role === player.role
).length;
const roleGap = roleTarget - sameRolePlayers;

if (roleGap >= 3) {
  maximumBid += 3;
} else if (roleGap > 0) {
  maximumBid += 2;
} else {
  maximumBid -= 2;
}

  // 5. Add squad pressure
  maximumBid += squadPressure;
  // Reserve purse for the remaining players needed to reach 20

const targetSize = getTargetSquadSize(team);

const playersStillNeeded = Math.max(
  0,
  targetSize - team.squad.length - 1
);

const remainingPlayers = (
  reAuctionStarted ? reAuctionPlayers : auctionPlayers
).slice(playerIndex + 1);

const reserveForRemaining = remainingPlayers
  .map((p) => Number(p.basePrice) || 0)
  .sort((a, b) => a - b)
  .slice(0, playersStillNeeded)
  .reduce((sum, price) => sum + price, 0);

const availableForCurrentPlayer = Math.max(
  0,
  (Number(team.purse) || 0) - reserveForRemaining
);

maximumBid = Math.min(
  maximumBid,
  availableForCurrentPlayer
);


maximumBid = Math.min(maximumBid, availableForCurrentPlayer);
  const setLimit = getPlayerSet(player) === 1 ? 23 : 19;
maximumBid = Math.min(maximumBid, setLimit);

  // 6. Apply minimum and set-specific maximum
 // Use individual player valuation
// Reserve budget for the remaining squad

const remainingSlots = Math.max(
  0,
  targetSize - team.squad.length
);

if (remainingSlots === 0) return 0;




  // 7. Never exceed the team's available purse
  maximumBid = Math.min(maximumBid, team.purse);

  return maximumBid;
}

  

// Move to the next player

function nextPlayer() {
  const currentPlayers = auctionPlayers;

  const nextIndex = playerIndex + 1;

  console.log("Current player index:", playerIndex);
  console.log("Next player index:", nextIndex);
  console.log("Current players count:", currentPlayers.length);

  // Move to the next player
  if (nextIndex < currentPlayers.length) {
    setPlayerIndex(nextIndex);
    setBid(currentPlayers[nextIndex].basePrice);
    setCurrentBidder('');
    setTimeLeft(BIDDING_TIME);
    setAuctionStatus('Bidding');
    setCountdownStage(0);

    // Reset skip states for the next player
    setSkipRequested(false);

    return;
  }

  // All 250 players have been processed
  setCompleted(true);
  setAuctionStatus('Auction Completed');
}
  // Finish the current auction
  function sellPlayer() {
      if (isMultiplayer) {
    socket.emit("sellPlayer", { roomCode })
    return
  }
    if (!currentBidder) {
      return
    }

   const purchasedPlayer = {
  name: player.name,
  role: player.role,
  country: player.country,
  matches: player.matches,
  runs: player.runs,
  wickets: player.wickets,
  auctionSet: player.auctionSet,
  price: bid
}

    if (currentBidder === selectedTeam) {
      setPurse((previousPurse) => previousPurse - bid)

      setSquad((previousSquad) => [
        ...previousSquad,
        purchasedPlayer
      ])
    } else {
      setAiTeams((previousTeams) =>
        previousTeams.map((team) =>
          team.name === currentBidder
            ? {
                ...team,
                purse: team.purse - bid,
                squad: [
                  ...team.squad,
                  purchasedPlayer
                ]
              }
            : team
        )
      )
    }

    setAuctionResults((previousResults) => [
      ...previousResults,
      {
        name: player.name,
        team: currentBidder,
        price: bid
      }
    ])

    nextPlayer()
  }

  // Mark player as unsold
 
function unsoldPlayer() {
  // Play with Friends
  if (isMultiplayer) {
    socket.emit("playerUnsold", {
      roomCode
    })
    return
  }

  // Play with AI - existing logic
  setAuctionResults((previousResults) => [
    ...previousResults,
    {
      name: player.name,
      role: player.role,
      country: player.country,
      matches: player.matches,
      runs: player.runs,
      wickets: player.wickets,
      status: 'UNSOLD'
    }
  ])

  nextPlayer()
}

  




function skipPlayer() { 
  if (!player || !started || completed) return 
 
  // If an AI already has the highest bid, sell at that bid. 
  if (currentBidder && currentBidder !== selectedTeam) { 
    sellPlayer() 
    return 
  } 
 
  const playerSet = getPlayerSet(player) 
 
 const minimumBid = Number(player.basePrice) || 0;

const maxBidsBySet = {
  1: 23, // Marquee players
  2: 16, // Batters
  3: 16, // Bowlers
  4: 16, // All-rounders
  5: 14, // Wicketkeepers
  6: 5   // Emerging players
};

const maximumBid = Math.min(
  getPlayerValueLimit(player),
  maxBidsBySet[playerSet] ?? 19.75,
  playerSet === 1 ? 23 : 19.75
);
 
  const interestedTeams = aiTeams.filter((team) => {
if (team.squad.length >= getTargetSquadSize(team)) return false;

  const nextBid = currentBidder
    ? bid + BID_INCREMENT
    : player.basePrice;

  if (team.purse < nextBid) return false;

  const aiMaximum = Math.min(
    getAiMaximum(team),
    maximumBid
  );

  return aiMaximum >= nextBid;
});
  if (interestedTeams.length === 0) { 
    unsoldPlayer() 
    return 
  } 


  // Choose the AI team with the highest willingness to pay.
 interestedTeams.sort(
  (a, b) =>
    Math.min(getAiMaximum(b), maximumBid) -
    Math.min(getAiMaximum(a), maximumBid)
)

  const selectedAI = interestedTeams[0]

  // Estimate price from player performance and set.
  const performanceScore =
    player.role === 'Bowler'
      ? player.wickets / 50
      : player.role === 'All-Rounder'
        ? player.runs / 1500 + player.wickets / 50
        : player.runs / 1000

  const performancePrice = minimumBid + performanceScore

  const salePrice = Math.min(
    maximumBid,
    getAiMaximum(selectedAI),
    selectedAI.purse,
    Math.max(minimumBid, performancePrice, bid)
  )

  // Update the AI team and auction results.
  setAiTeams((previousTeams) =>
    previousTeams.map((team) =>
      team.name === selectedAI.name
        ? {
            ...team,
            purse: team.purse - salePrice,
            squad: [
              ...team.squad,
              { ...player, price: salePrice }
            ]
          }
        : team
    )
  )

  setAuctionResults((previousResults) => [
    ...previousResults,
    {
      name: player.name,
      team: selectedAI.name,
      price: salePrice
    }
  ])

  nextPlayer()
}





  // Place a bid
 
function placeBid() {
  if (
    player.country !== "India" &&
    getForeignPlayersCount(squad) >= MAX_FOREIGN_PLAYERS
  ) {
    alert("Your team already has 8 overseas players!")
    return
  }

  let nextBid

  if (!currentBidder) {
    nextBid = player.basePrice
  } else {
    nextBid = bid + BID_INCREMENT
  }

  if (nextBid > purse) {
    alert("Not enough purse!")
    return
  }

  // Play with Friends: send bid to server
  if (isMultiplayer) {
   socket.emit(
  "placeBid",
  {
    roomCode,
    teamName: selectedTeam,
    bid: nextBid
  },
  (response) => {
    if (!response?.success) {
      alert(response?.message || "Bid failed")
    }
  }
)
    return
  }

  // Play with AI: keep existing logic
  setBid(nextBid)
  setCurrentBidder(selectedTeam)
  setTimeLeft(BIDDING_TIME)
  setAuctionStatus("Bidding")
  setCountdownStage(0)
}

function placeQuickBid(increment) {
  if (!player || countdownStage > 0) return;

  if (
    player.country !== "India" &&
    getForeignPlayersCount(squad) >= MAX_FOREIGN_PLAYERS
  ) {
    alert("Your team already has 8 overseas players!");
    return;
  }

  const nextBid = currentBidder
    ? bid + increment
    : player.basePrice + increment;

  if (nextBid > purse) {
    alert("Not enough purse!");
    return;
  }

  // Play with Friends: send bid to server
if (isMultiplayer) {
  if (bidRequestInProgress.current) return;

  bidRequestInProgress.current = true;

  socket.emit(
    "placeBid",
    {
      roomCode,
      teamName: selectedTeam,
      bid: nextBid
    },
    (response) => {
      bidRequestInProgress.current = false;

      if (!response?.success) {
        alert(response?.message || "Bid failed");
      }
    }
  );

  return;
}

  setBid(nextBid);
  setCurrentBidder(selectedTeam);
  setTimeLeft(BIDDING_TIME);
  setAuctionStatus("Bidding");
  setCountdownStage(0);
}


  function aiBid() {
     console.log('AI BID FUNCTION CALLED')
  if (!started || completed || countdownStage > 0 || !player) {
    console.log('AI BID STOPPED:', {
      started,
      completed,
      countdownStage,
      player
    })
    return
  }
  

const playerSet = getPlayerSet(player);

let bidIncrement = BID_INCREMENT;

if (playerSet === 1) {
  bidIncrement = 0.5;
} else if (playerSet === 2) {
  bidIncrement = 1;
}
const maxBidsBySet = {
  1: 23, // Marquee players
  2: 16, // Batters
  3: 16, // Bowlers
  4: 16, // All-rounders
  5: 14, // Wicketkeepers
  6: 5   // Emerging players
};

const maximumBid = Math.min(
  getPlayerValueLimit(player),
  maxBidsBySet[playerSet] ?? 19.75,
  playerSet === 1 ? 23 : 19.75
);

// Adjust AI budget based on player performance
let performanceScore = 0;

const runs = Number(player.runs) || 0;
const wickets = Number(player.wickets) || 0;
const matches = Number(player.matches) || 0;

if (player.role === 'Batsman' || player.role === 'Wicket-Keeper') {
  performanceScore = runs / 500 + matches / 100;
} else if (player.role === 'Bowler') {
  performanceScore = wickets / 25 + matches / 100;
} else if (player.role === 'All-Rounder') {
  performanceScore = runs / 1000 + wickets / 25 + matches / 100;
}

performanceScore = Math.min(6, Number(performanceScore.toFixed(2)));



const nextBid = currentBidder
  ? bid + bidIncrement
  : player.basePrice;

if (nextBid > maximumBid) {
  return;
}

  // Find AI teams that can afford the next bid
  const interestedTeams = aiTeams.filter((team) => {
    // Team already has 25 players
   
    // Team already has 25 players
    if (team.squad.length >= getTargetSquadSize(team)) {
  return false;
}


    // Team already has 8 overseas players
    if (
      player.country !== "India" &&
      getForeignPlayersCount(team.squad) >= MAX_FOREIGN_PLAYERS
    ) {
      return false
    }


    // AI is already the highest bidder
    if (team.name === currentBidder) {
      return false
    }

    // Cannot afford the next bid
    if (team.purse < nextBid) {
      return false
    }

    // Check AI's maximum willingness
const aiMaximum = Math.min(
  getAiMaximum(team),
  getPlayerValueLimit(player),
  team.purse
);

return aiMaximum >= nextBid;
  })

  // No AI team wants to continue
  if (interestedTeams.length === 0) {
  if (!currentBidder) {
    setAuctionStatus('UNSOLD')

    setTimeout(() => {
      unsoldPlayer()
    }, 1000)
  }

  return
}
  // Calculate which AI team has the strongest reason to bid
  const scoredTeams = interestedTeams.map((team) => {
    let score = 0

    const playersNeeded = getPlayersNeeded(team)

    const sameRolePlayers = team.squad.filter(
      (item) => item.role === player.role
    ).length

    const playerSet = getPlayerSet(player)

    // High-value players attract more interest
    if (playerSet === 2) {
      score += 4
    } else if (playerSet === 1) {
      score += 3
    } else if (playerSet === 4) {
      score += 2
    } else {
      score += 1
    }

    // Team needs players
    if (playersNeeded >= 8) {
      score += 4
    } else if (playersNeeded >= 5) {
      score += 3
    } else if (playersNeeded >= 2) {
      score += 1
    }

   // Prioritize roles according to each AI team's strategy
const roleTarget = getRoleTarget(team, player.role);
const roleGap = roleTarget - sameRolePlayers;


if (roleGap >= 3) {
  score += 5;
} else if (roleGap > 0) {
  score += 3;
} else {
  score -= 3;
}

    // Teams below minimum squad size become more aggressive
    if (team.squad.length < MIN_SQUAD_SIZE) {
      score += 3
    }

    return {
      team,
      score
    }
  })

  // Highest priority team gets the bid
 // Give all eligible teams a chance instead of always
// selecting the same highest-scoring team.
scoredTeams.sort((a, b) => {
  const scoreDifference = b.score - a.score;

  // Keep close-scoring teams competitive.
  if (Math.abs(scoreDifference) <= 2) {
    return Math.random() - 0.5;
  }

  return scoreDifference;
});


  // Smart AI selection: combine team needs, performance and budget
  const playerValue =
    player.role === "Bowler"
      ? (player.wickets || 0) / 10
      : player.role === "All-Rounder"
      ? (player.runs || 0) / 1000 + (player.wickets || 0) / 10
      : (player.runs || 0) / 1000

  const scoredWithStrategy = scoredTeams.map(({ team, score }) => {
    const purseRatio = team.purse / Math.max(team.purse + (team.squad.length * 1.5), 1)

    // Teams with healthy budgets can compete more confidently
    const budgetBonus = purseRatio > 0.6 ? 2 : purseRatio < 0.25 ? -3 : 0

    // Strong performance slightly increases interest
    const performanceBonus = Math.min(playerValue, 4)

    // Small variation prevents identical decisions every time
    const variation = Math.random() * 2.5

    return {
      team,
      score: score + budgetBonus + performanceBonus + variation
    }
  })

  scoredWithStrategy.sort((a, b) => b.score - a.score)

  // Give every eligible AI team a chance, while
// keeping stronger teams more likely to bid.
const minimumScore = Math.min(
  ...scoredWithStrategy.map(item => item.score)
);

const weightedTeams = scoredWithStrategy.map(item => ({
  team: item.team,
  weight: Math.max(1, item.score - minimumScore + 1)
}));

const totalWeight = weightedTeams.reduce(
  (total, item) => total + item.weight,
  0
);

let randomValue = Math.random() * totalWeight;

let selectedAI = weightedTeams[0].team;

for (const item of weightedTeams) {
  randomValue -= item.weight;

  if (randomValue <= 0) {
    selectedAI = item.team;
    break;
  }
}

  setBid(nextBid)
  setCurrentBidder(selectedAI.name)
  setTimeLeft(BIDDING_TIME)
  setAuctionStatus('Bidding')
  setCountdownStage(0)
}
useEffect(() => {
  if (
    !started ||
    completed ||
    countdownStage > 0 ||
    isMultiplayer
  ) {
    return
  }

 const delay = skipRequested
  ? 0
  : (Math.floor(Math.random() * 3000) + 2000) / gameSpeed;

  const aiTimer = setTimeout(() => {
    if (skipRequested) {
      setSkipRequested(false)
    }

    aiBid()
  }, delay)

  return () => clearTimeout(aiTimer)
}, [
  started,
  completed,
  countdownStage,
  bid,
  aiTeams,
  currentBidder,
  skipRequested
])


  // Main 20-second timer
  useEffect(() => {
   if (!started || completed || isMultiplayer) {
  return
}

    if (countdownStage > 0) {
      return
    }

    if (timeLeft <= 0) {
  if (isMultiplayer) {
    return
  }

  if (currentBidder) {
    setAuctionStatus('Going Once...')
    setCountdownStage(1)
  } else {
    unsoldPlayer()
  }

  return
}

    const timer = setTimeout(() => {
      setTimeLeft((previousTime) => previousTime - 1)
    }, 1000 / gameSpeed)

    return () => clearTimeout(timer)
  }, [
    timeLeft,
    started,
    completed,
    currentBidder,
    countdownStage
  ])

  // Going Once / Going Twice
  useEffect(() => {
    if (countdownStage === 0) {
      return
    }

    const timer = setTimeout(() => {
      if (countdownStage === 1) {
        setAuctionStatus('Going Twice...')
        setCountdownStage(2)
      } else if (countdownStage === 2) {
        setAuctionStatus('SOLD!')
        setCountdownStage(3)
      }
    }, 3000 / gameSpeed)

    return () => clearTimeout(timer)
  }, [countdownStage])

  // Complete automatic sale after SOLD message
  useEffect(() => {
    if (countdownStage !== 3) {
      return
    }

    const timer = setTimeout(() => {
      sellPlayer()
    }, 1000 / gameSpeed)

    return () => clearTimeout(timer)
  }, [countdownStage])

if (inRoom) {
  return (
    <div className="waiting-room">
      <h1>IPL Auction - Waiting Room</h1>

      <h2>Room Code: {roomCode}</h2>

      <p>Share this code with your friends!</p>

      <h3>Players Joined</h3>

      {roomPlayers.map((player) => (
        <div key={player.id} className="waiting-player">
          <p>{player.name}</p>
          <p>Team: {player.team || "Not selected"}</p>
        </div>
      ))}

      <p>{roomMessage}</p>
      
{isHost && (
  <button
    onClick={() => {
      socket.emit("startAuction", { roomCode }, (response) => {
          console.log("Start auction response:", JSON.stringify(response, null, 2))
        if (!response || !response.success) {
          setRoomMessage(
            response?.message || "Could not start auction."
          )
        }
      })
    }}
  >
    Start Auction
  </button>
)}


     <button onClick={() => {
  setInRoom(false)
  setRoomMessage("")
}}>
  Back to Home
</button>
    </div>
  )
}
  // HOME SCREEN
  
if (!started) {
  return (
    <div>
      <nav>
        <h2>IPL Auction</h2>
      </nav>

      <main>
        <audio
  ref={bgmRef}
  src="/sounds/auction-bgm.mp3"
  loop
  preload="auto"
/>


        <section className="home-hero">
          <div className="hero-badge">
            ✦ THE ULTIMATE CRICKET AUCTION ✦
          </div>

          <button
            className="music-toggle"
            onClick={() => {
              if (!bgmRef.current) return;

              if (bgmOn) {
                bgmRef.current.pause();
                setBgmOn(false);
              } else {
                bgmRef.current.play()
                  .then(() => setBgmOn(true))
                  .catch(() => setBgmOn(false));
              }
            }}
          >
            {bgmOn ? "🔇 Music Off" : "🎵 Music On"}
          </button>

          <div className="hero-emblem">🏆</div>

          <p className="hero-label">WELCOME TO BIDPRO</p>

          <h1>BUILD YOUR DREAM IPL TEAM</h1>

          <p className="hero-description">
            Experience the thrill of bidding. Choose your team,
            compete with friends and become the ultimate auction champion!
          </p>

          <h2 className="mode-heading">CHOOSE YOUR GAME MODE</h2>

          <div className="game-mode-grid">
            <button
              className="game-mode-card"
              onClick={() => setGameMode("ai")}
            >
              <span className="mode-icon">🤖</span>
              <strong>PLAY WITH AI</strong>
              <small>Challenge intelligent AI teams</small>
              <span className="mode-arrow">PLAY NOW →</span>
            </button>

            <button
              className="game-mode-card"
              onClick={() => setGameMode("friends")}
            >
              <span className="mode-icon">👥</span>
              <strong>PLAY WITH FRIENDS</strong>
              <small>Join your friends in a live auction</small>
              <span className="mode-arrow">PLAY NOW →</span>
            </button>

            <button
              className="game-mode-card"
              onClick={() => setGameMode("faceoff")}
            >
              <span className="mode-icon">⚔️</span>
              <strong>AUCTION FACE-OFF</strong>
              <small>Compete head-to-head</small>
              <span className="mode-arrow">PLAY NOW →</span>
            </button>
          </div>

        {gameMode === "" && (
  <div className="home-team-section">
    <p>FEATURED IPL TEAMS</p>

    <div className="home-team-logos">
      {teams.map((team) => (
        <div className="home-team-logo" key={team}>
          <img src={teamLogos[team]} alt={team} />
          <span>{team}</span>
        </div>
      ))}
    </div>
  </div>
)}
        </section>



       {gameMode === "ai" && (
  <div>
    <h2>Select Your Team</h2>

  <div className="team-dropdown">

  <button
    className="team-dropdown-button"
    onClick={() => setShowTeamDropdown(!showTeamDropdown)}
  >
    {selectedTeam ? (
      <>
        <img src={teamLogos[selectedTeam]} alt="" />
        <span>{selectedTeam}</span>
      </>
    ) : (
      <span>Choose a team</span>
    )}

    <span className="dropdown-arrow">
      {showTeamDropdown ? "▲" : "▼"}
    </span>
  </button>

  {showTeamDropdown && (
    <div className="team-dropdown-list">
      {teams.map((team) => (
        <button
          key={team}
          className={`team-option ${
            selectedTeam === team ? "selected" : ""
          }`}
          onClick={() => {
            setSelectedTeam(team);
            setShowTeamDropdown(false);
          }}
        >
          <img src={teamLogos[team]} alt="" />
          <span>{team}</span>
        </button>
      ))}
    </div>
  )}

</div>
    <br />
    <br />

   <button onClick={startGame}>
  Start Auction
</button>
  </div>
)}
{gameMode === "faceoff" && (
  <div>
    <h2>Auction Face-Off</h2>
    <p>Challenge a friend. Build your dream IPL team!</p>

   <TeamDropdown
  selectedTeam={selectedTeam}
  setSelectedTeam={setSelectedTeam}
/>
    <br />
    <br />

    <button onClick={createRoom}>Create Room</button>

    <br />
    <br />

    <input
      type="text"
      placeholder="Enter room code"
      value={roomCode}
      onChange={(event) =>
        setRoomCode(event.target.value.toUpperCase())
      }
    />

    <br />
    <br />

    <button onClick={joinRoom}>Join Room</button>

    <p>{roomMessage}</p>
  </div>
)}

 

{gameMode === "friends" && (
  <div>
    <h2>Play with Friends</h2>

   <TeamDropdown
  selectedTeam={selectedTeam}
  setSelectedTeam={setSelectedTeam}
/>

    <br />
    <br />

    <button onClick={createRoom}>Create Room</button>

    <br />
    <br />

    <input
      type="text"
      placeholder="Enter room code"
      value={roomCode}
      onChange={(event) =>
        setRoomCode(event.target.value.toUpperCase())
      }
    />

    <br />
    <br />

    <button onClick={joinRoom}>Join Room</button>

    <p>{roomMessage}</p>
  </div>
)}

        


{gameMode !== "" && (
  <div className="game-rules">
    <h2>📘 {gameMode === "ai"
      ? "Play with AI — Rules"
      : gameMode === "friends"
        ? "Play with Friends — Rules"
        : "Auction Face-Off — Rules"}
    </h2>

    {gameMode === "ai" && (
      <ul>
        <li>Select your IPL team before starting.</li>
        <li>Compete against AI teams during the auction.</li>
        <li>Place bids before the countdown ends.</li>
        <li>Stay within your ₹125 Cr purse.</li>
        <li>The highest bidder wins the player.</li>
      </ul>
    )}

    {gameMode === "friends" && (
      <ul>
        <li>Create a room or join with a room code.</li>
        <li>Each player must select a different IPL team.</li>
        <li>At least 2 human players are required to start.</li>
        <li>Compete with other players and AI teams.</li>
        <li>Use View Squad to inspect team players.</li>
      </ul>
    )}

    {gameMode === "faceoff" && (
      <ul>
        <li>Exactly 2 human players compete.</li>
        <li>Each player selects a different IPL team.</li>
        <li>No AI teams participate in this mode.</li>
        <li>Bid for 70 players and manage your ₹125 Cr purse.</li>
        <li>View your opponent's squad during the auction.</li>
        <li>Compare final team scores after the auction.</li>
      </ul>
    )}
  </div>
)}

</main>
    </div>
  )
}

  // AUCTION COMPLETED SCREEN
  
if (completed) {
  
const faceoffTeams = teamStates.filter(
  (team) => !team.isAI
)

const finalTeamRankings = (
  gameMode === "faceoff"
    ? faceoffTeams
    : [
        { name: selectedTeam, squad: squad, purse: purse },
        ...aiTeams
      ]
)
  .map((team) => ({
    ...team,
    score: calculateTeamScore(team.squad || [], team.purse ?? 0)
  }))
  .sort((a, b) => b.score.total - a.score.total)

const predictedWinner = finalTeamRankings[0]
return (

      <div>
        <nav>
          <h2>IPL Auction</h2>
        </nav>

        <main>
          <h1>🏆 Auction Completed!</h1>
          
<div className="winner-card">
  <h2>🏆 Predicted Auction Winner</h2>

 
<h2>
  {finalTeamRankings.length === 0
    ? "No team results available"
    : finalTeamRankings.length > 1 &&
      finalTeamRankings[0].score.total ===
      finalTeamRankings[1].score.total
      ? "🤝 It's a Tie!"
      : gameMode === "faceoff"
        ? "🏆 Best Team in Auction Face-Off"
        : "🏆 Predicted Auction Winner"}
</h2>

{finalTeamRankings.length > 0 && (
  <>
    <h1>{predictedWinner.name}</h1>

    <h2>{predictedWinner.score.total}/100 Points</h2>

    <p>Players Purchased: {predictedWinner.score.players}</p>

    <p>
      Remaining Purse: ₹
      {predictedWinner.score.remainingPurse.toFixed(2)} Cr
    </p>
  </>
)}
</div>

<h2>🏆 Final Team Rankings</h2>

<div className="team-results-grid">
  {finalTeamRankings.map((team, index) => (
    <div className="team-results-column" key={team.name}>
      <h3>
        {index === 0 ? "🏆 " : ""}
        {index + 1}. {team.name}
      </h3>

      <h2>{team.score.total}/100</h2>

      <p>Players: {team.score.players}</p>
      <p>Player Quality: {team.score.quality}/40</p>
      <p>Squad Completeness: {team.score.completeness}/30</p>
      <p>Squad Balance: {team.score.balance}/20</p>
      <p>Purse Management: {team.score.purse}/10</p>
      <p>
        Remaining Purse: ₹
        {team.score.remainingPurse.toFixed(2)} Cr
      </p>
    </div>
  ))}
</div>


          <h2>{selectedTeam}</h2>
    

          <h3>
            Remaining Purse: ₹{displayedPurse.toFixed(2)} Cr
          </h3>

          <h3>
            Players Purchased: {squad.length}
          </h3>

         
{(gameMode === "faceoff" || gameMode === "friends") ? (
  <div className="team-results-grid">
    {teamStates
      .filter((team) => !team.isAI)
      .map((team) => (
        <div className="team-results-column" key={team.name}>
          <h2>
            {team.name === selectedTeam
              ? "👤 My Squad"
              : "⚔️ Opponent Squad"}
          </h2>

          <p>Players: {team.squad.length}</p>
          <p>
            Remaining Purse: ₹{Number(team.purse).toFixed(2)} Cr
          </p>

          {team.squad.length === 0 ? (
            <p>No players purchased yet.</p>
          ) : (
            team.squad.map((item, index) => (
              <p key={index}>
                {index + 1}. {item.name} — {item.role} — ₹
                {Number(item.price).toFixed(2)} Cr
              </p>
            ))
          )}
        </div>
      ))}
  </div>
) : (
  <>
    <h2>Your Squad</h2>

    {squad.length === 0 ? (
      <p>No players purchased.</p>
    ) : (
      squad.map((item, index) => (
        <p key={index}>
          {item.name} — {item.role} — ₹
          {Number(item.price).toFixed(2)} Cr
        </p>
      ))
    )}
  </>
)}


         
    

<h2>Auction Results — Team-wise</h2>

<div className="team-results-grid">
 {[
  ...(gameMode === "faceoff"
    ? teamStates.filter((team) => !team.isAI)
    : [...aiTeams, { name: selectedTeam }])
].map((team) => {
    const teamResults = auctionResults.filter(
      (result) =>
        result.team === team.name &&
        result.status !== "UNSOLD"
    );

    return (
      <div className="team-results-column" key={team.name}>
        <h3>{team.name}</h3>

        {teamResults.length === 0 ? (
          <p>No players purchased.</p>
        ) : (
          teamResults.map((result, index) => (
            <div className="team-player" key={index}>
              <strong>
                {index + 1}. {result.name}
              </strong>
              <p>{result.role}</p>
              <p>₹{Number(result.price).toFixed(2)} Cr</p>
            </div>
          ))
        )}
      </div>
    );
  })}
</div>

<button onClick={() => window.location.reload()}>
  Play Again
</button>
</main>
</div>
)
  }




 if (loadingPlayers || auctionPlayers.length === 0) {
  return <h2>Loading IPL players...</h2>
}

// HOME SCREEN

if (!started) {
  return (
    <div>
      <nav>
        <h2>IPL Auction</h2>
      </nav>

      <main>
        <h1>IPL Cricket Auction Game</h1>

        <p>
          Build your dream IPL team through bidding!
        </p>

        <h2>Select Your Team</h2>

        <select
          value={selectedTeam}
          onChange={(event) =>
            setSelectedTeam(event.target.value)
          }
        >
          <option value="">Choose a team</option>

          {teams.map((team) => (
            <option key={team} value={team}>
              {team}
            </option>
          ))}
        </select>

        <br />
        <br />

      <button onClick={startGame}>
  Start Auction
</button>
      </main>
    </div>
  )
}
// AUCTION COMPLETED SCREEN




  // AUCTION SCREEN
  return (
    <div>
      <nav>
        <h2>IPL Auction</h2>
      </nav>

      <main>
        <h1>Auction Room</h1>
       
<div className="team-heading">
 <img
  src={teamLogos[selectedTeam]}
  alt={selectedTeam}
  style={{
    width: "120px",
    height: "70px",
    objectFit: "contain"
  }}
/>
  <button onClick={() => setViewTeam({
  name: selectedTeam,
  squad: currentTeamSquad
})}>
  View Squad ({currentTeamSquad.length})
</button>
</div>


        <h2>
          Your Purse: ₹{displayedPurse.toFixed(2)} Cr
        </h2>

        <p>
          Player {playerIndex + 1} of {auctionPlayers.length}
        </p>

       
<div className="player-card" key={player?.name}>
  <div className="player-card-top">
    <span className="player-set">
      SET {getPlayerSet(player)}
    </span>
    <span className="auction-live">
      <span className="live-dot"></span> LIVE AUCTION
    </span>
  </div>

  <div className="player-hero">
    <div className="player-art">
      <div className="art-halo"></div>
      <span className="art-number">BIDPRO</span>
      <span className="art-cricketer">🏏</span>
      <span className="art-stars">✦ ✦ ✦</span>
    </div>

    <div className="player-identity">
      <p className="eyebrow">PLAYER ON THE BLOCK</p>
      <h2>{player.name}</h2>
      <p className="player-role">
        {player.country} • {player.role}
      </p>
      <div
        className={`player-status ${
          auctionStatus === "SOLD!"
            ? "sold"
            : auctionStatus === "UNSOLD"
            ? "unsold"
            : ""
        }`}
      >
        {auctionStatus}
      </div>
    </div>
  </div>

  <div className="performance">
    <h3>PLAYER STATS</h3>
    <div className="stats-grid">
      <div className="stat-item">
        <span>Matches</span>
        <strong>{player.matches}</strong>
      </div>
      <div className="stat-item">
        <span>Runs</span>
        <strong>{player.runs}</strong>
      </div>
      <div className="stat-item">
        <span>Wickets</span>
        <strong>{player.wickets}</strong>
      </div>
    </div>
  </div>

  <div className="auction-price-row">
    <div>
      <span className="price-label">BASE PRICE</span>
      <strong>₹{player.basePrice.toFixed(2)} Cr</strong>
    </div>
    <div className="current-bid">
      <span className="price-label">CURRENT BID</span>
      <strong>₹{bid.toFixed(2)} Cr</strong>
    </div>
  </div>

  <div className="highest-bidder">
    <span>HIGHEST BIDDER</span>
    <strong>{currentBidder || "No bids yet"}</strong>
  </div>

  <div className="auction-timer">
    <span>⏱</span>
    <span>Time left</span>
    <strong>{timeLeft}s</strong>
  </div>
 {!isMultiplayer && (
  <button
    className="speed-button"
    onClick={() => {
      setGameSpeed(prev => prev === 1 ? 2 : 1);
    }}
  >
    {gameSpeed === 1 ? "⏩ 2× Speed" : "▶ 1× Speed"}
  </button>
)}
  <div className="auction-actions">
    <button
      className="bid-button"
      onClick={placeBid}
      disabled={countdownStage > 0}
    >
      🔨 PLACE BID ₹
      {(currentBidder ? bid + BID_INCREMENT : player.basePrice).toFixed(2)}
      {" "}Cr
    </button>
    
<div className="quick-bid-buttons">
  <button
    onClick={() => placeQuickBid(3)}
    disabled={
      !player ||
      countdownStage > 0 ||
      (currentBidder ? bid + 3 : player.basePrice + 3) > purse
    }
  >
    + ₹3 Cr
  </button>

  <button
    onClick={() => placeQuickBid(5)}
    disabled={
      !player ||
      countdownStage > 0 ||
      (currentBidder ? bid + 5 : player.basePrice + 5) > purse
    }
  >
    + ₹5 Cr
  </button>
</div>


    {!isMultiplayer && (
      <button
        className="skip-button"
        onClick={skipPlayer}
        disabled={!player || countdownStage > 0}
      >
        SKIP PLAYER
      </button>
    )}
  </div>
</div>

{gameMode === "faceoff" ? (
  <>
    <h2>Opponent Team</h2>

   
<div style={{
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "8px",
  width: "100%"
}}>
  {teamStates
    .filter(team => !team.isAI && team.name !== selectedTeam)
    .map(team => (
      <div
        key={team.name}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "8px",
          minWidth: 0,
          background: "#10251f",
          border: "1px solid #345443",
          borderRadius: "10px"
        }}
      >
        <img
          src={teamLogos[team.name]}
          alt={team.name}
          style={{
            width: "36px",
            height: "36px",
            objectFit: "contain",
            flexShrink: 0
          }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: "11px" }}>
            ₹{Number(team.purse).toFixed(2)} Cr
          </strong>
          <div style={{ fontSize: "10px" }}>
            {team.squad.length} players
          </div>
        </div>

        <button
          style={{
            padding: "6px",
            margin: 0,
            fontSize: "10px"
          }}
          onClick={() => setViewTeam(team)}
        >
          Squad ({team.squad.length})
        </button>
      </div>
    ))}
</div>

  </>

) : gameMode === "friends" ? (
  <>
    <h2>Friends' Teams</h2>

   <div style={{
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  gap: "8px",
  width: "100%"
}}>
      {teamStates
        .filter(team => !team.isAI && team.name !== selectedTeam)
        .map(team => (
          <div
            key={team.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "5px",
              padding: "8px",
              minWidth: 0,
              background: "#10251f",
              border: "1px solid #345443",
              borderRadius: "10px"
            }}
          >
            <img
              src={teamLogos[team.name]}
              alt={team.name}
              style={{
                width: "34px",
                height: "34px",
                objectFit: "contain",
                flexShrink: 0
              }}
            />

            <div style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ fontSize: "11px" }}>
                ₹{Number(team.purse).toFixed(2)} Cr
              </strong>
              <div style={{ fontSize: "10px" }}>
                {team.squad.length} players
              </div>
            </div>

            <button
              style={{
                padding: "6px",
                margin: 0,
                fontSize: "10px",
                whiteSpace: "nowrap"
              }}
              onClick={() => setViewTeam(team)}
            >
              Squad ({team.squad.length})
            </button>
          </div>
        ))}
    </div>

    <h2>AI Teams</h2>

    <div style={{
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: "8px",
      width: "100%"
    }}>
      {displayedAiTeams.map(team => (
        <div
          key={team.name}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "8px",
            minWidth: 0,
            background: "#10251f",
            border: "1px solid #345443",
            borderRadius: "10px"
          }}
        >
          <img
            src={teamLogos[team.name]}
            alt={team.name}
            style={{
              width: "34px",
              height: "34px",
              objectFit: "contain",
              flexShrink: 0
            }}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ fontSize: "11px" }}>
              ₹{Number(team.purse).toFixed(2)} Cr
            </strong>
            <div style={{ fontSize: "10px" }}>
              {team.squad.length} players
            </div>
          </div>

          <button
            style={{
              padding: "6px",
              margin: 0,
              fontSize: "10px",
              whiteSpace: "nowrap"
            }}
            onClick={() => setViewTeam(team)}
          >
            Squad ({team.squad.length})
          </button>
        </div>
      ))}
    </div>
  </>
) : (

<>
  <h2>AI Teams</h2>

  <div style={{
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "8px",
    width: "100%"
  }}>
    {displayedAiTeams.map(team => (
      <div
        key={team.name}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          padding: "8px",
          minWidth: 0,
          background: "#10251f",
          border: "1px solid #345443",
          borderRadius: "10px"
        }}
      >
        <img
          src={teamLogos[team.name]}
          alt={team.name}
          style={{
            width: "34px",
            height: "34px",
            objectFit: "contain",
            flexShrink: 0
          }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ fontSize: "11px" }}>
            ₹{Number(team.purse).toFixed(2)} Cr
          </strong>
          <div style={{ fontSize: "10px" }}>
            {team.squad.length} players
          </div>
        </div>

        <button
          style={{
            padding: "6px",
            margin: 0,
            fontSize: "10px",
            whiteSpace: "nowrap"
          }}
          onClick={() => setViewTeam(team)}
        >
          Squad ({team.squad.length})
        </button>
      </div>
    ))}
  </div>
</>
)}
{/* FACE-OFF: FIVE PLAYER SETS */}
{gameMode === "faceoff" && (
  <>
    <div className="auction-set-filter">
      {faceoffSetPlayers.map((set) => (
        <button
          key={set.id}
          onClick={() =>
            setSelectedFaceoffSet(
              selectedFaceoffSet === set.id ? null : set.id
            )
          }
          className={selectedFaceoffSet === set.id ? "active" : ""}
        >
          SET {set.id}
        </button>
      ))}
    </div>

    {selectedFaceoffSet !== null && (
      <div className="auction-set-players">
        {faceoffSetPlayers
          .find((set) => set.id === selectedFaceoffSet)
          .players.map((faceoffPlayer, index) => {
            const actualIndex =
              (selectedFaceoffSet - 1) * 14 + index;

            return (
              <div
                key={faceoffPlayer._id || faceoffPlayer.name}
                className={`auction-set-player ${
                  actualIndex === playerIndex ? "live-player" : ""
                }`}
              >
                <strong>{faceoffPlayer.name}</strong>
                <span>{faceoffPlayer.role}</span>
                <span>
                  {actualIndex === playerIndex
                    ? "NOW LIVE"
                    : actualIndex > playerIndex
                    ? "UPCOMING"
                    : "PASSED"}
                </span>
              </div>
            );
          })}
      </div>
    )}
  </>
)}
{gameMode !== "faceoff" && (
  <>
    {/* AUCTION SET FILTER */}
    <div className="auction-set-filter">
      {[
        { id: 1, name: "MARQUEE" },
        { id: 2, name: "BATTERS" },
        { id: 3, name: "BOWLERS" },
        { id: 4, name: "ALL-ROUNDERS" },
        { id: 5, name: "WICKETKEEPERS" },
        { id: 6, name: "EMERGING" }
      ].map((set) => (
        <button
          key={set.id}
          onClick={() =>
            setSelectedAuctionSet(
              selectedAuctionSet === set.id ? null : set.id
            )
          }
          className={
            selectedAuctionSet === set.id ? "active" : ""
          }
        >
          SET {set.id} - {set.name}
        </button>
      ))}
    </div>

    {selectedAuctionSet !== null && (
      <div className="auction-set-players">
        {auctionPlayers
          .map((player, index) => ({ player, index }))
          .filter(({ player }) =>
            getPlayerSet(player) === selectedAuctionSet
          )
          .map(({ player, index }) => (
            <div
              key={player._id || player.name}
              className={`auction-set-player ${
                index === playerIndex ? "live-player" : ""
              }`}
            >
              <strong>{player.name}</strong>
              <span>{player.role}</span>
              <span>
                {index === playerIndex
                  ? "NOW LIVE"
                  : index > playerIndex
                  ? "UPCOMING"
                  : "PASSED"}
              </span>
            </div>
          ))}
      </div>
    )}
  </>
)}




{viewTeam && (
  <div className="squad-popup">
    <div className="squad-popup-content">
      <h2>{viewTeam.name} — Squad</h2>

      <button onClick={() => setViewTeam(null)}>Close</button>

     
     {viewTeam.squad.length === 0 ? (
  <p>No players purchased yet.</p>
) : (
  ["BATTERS", "BOWLERS", "WICKET KEEPERS", "ALL-ROUNDERS"].map((group) => {
    const players = viewTeam.squad.filter((item) => {
      const role = String(item.role || "").toLowerCase();

      if (group === "BATTERS") return role.includes("batsman");
      if (group === "BOWLERS") return role.includes("bowler");
      if (group === "WICKET KEEPERS") return role.includes("wicket");
      if (group === "ALL-ROUNDERS") return role.includes("all-round");
      return false;
    });

    if (players.length === 0) return null;

    return (
      <div className="squad-role-group" key={group}>
        <h3>{group}</h3>

        {players.map((item, index) => (
          <p key={item.name}>
            {index + 1}. {item.name} — {item.role} — ₹
            {Number(item.price).toFixed(2)} Cr
          </p>
        ))}
      </div>
    );
  })
)}

      </div>  
    </div>   
)}

</main>
    </div>
  )
}


export default App
