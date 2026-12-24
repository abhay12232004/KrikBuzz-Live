// Fictional teams and players (positions 7-11 are bowlers, at least 5 per side)
export const TEAMS = {
  MUM: {
    code: 'MUM',
    name: 'Mumbai Monsoons',
    players: [
      { id: 'm1', name: 'Arjun Rao', role: 'batter' },
      { id: 'm2', name: 'Rohan Deshmukh', role: 'batter' },
      { id: 'm3', name: 'Vivaan Iyer', role: 'batter' },
      { id: 'm4', name: 'Karan Mehta', role: 'batter' },
      { id: 'm5', name: 'Dev Kulkarni', role: 'keeper' },
      { id: 'm6', name: 'Nikhil Joshi', role: 'allrounder' },
      { id: 'm7', name: 'Siddharth Nair', role: 'bowler' },
      { id: 'm8', name: 'Pranav Sawant', role: 'bowler' },
      { id: 'm9', name: 'Vikram Patil', role: 'bowler' },
      { id: 'm10', name: 'Harsh Verma', role: 'bowler' },
      { id: 'm11', name: 'Ayaan Shaikh', role: 'bowler' }
    ]
  },
  DEL: {
    code: 'DEL',
    name: 'Delhi Comets',
    players: [
      { id: 'd1', name: 'Ananya Sharma', role: 'batter' },
      { id: 'd2', name: 'Meera Kapoor', role: 'batter' },
      { id: 'd3', name: 'Aditi Malhotra', role: 'batter' },
      { id: 'd4', name: 'Rhea Bansal', role: 'batter' },
      { id: 'd5', name: 'Tanvi Gupta', role: 'keeper' },
      { id: 'd6', name: 'Ishaan Arora', role: 'allrounder' },
      { id: 'd7', name: 'Yash Gill', role: 'bowler' },
      { id: 'd8', name: 'Kabir Sen', role: 'bowler' },
      { id: 'd9', name: 'Manav Chawla', role: 'bowler' },
      { id: 'd10', name: 'Samar Bhatia', role: 'bowler' },
      { id: 'd11', name: 'Ritik Jain', role: 'bowler' }
    ]
  }
};

export function getTeam(code) {
  return TEAMS[code] || null;
}

export function getPlayerName(teamCode, playerId) {
  const team = TEAMS[teamCode];
  if (!team) return playerId;
  const p = team.players.find((pl) => pl.id === playerId);
  return p ? p.name : playerId;
}

export function findPlayerById(playerId) {
  for (const team of Object.values(TEAMS)) {
    const p = team.players.find((pl) => pl.id === playerId);
    if (p) return { ...p, teamCode: team.code };
  }
  return null;
}

export function getAllPlayerNames() {
  const names = [];
  for (const team of Object.values(TEAMS)) {
    for (const p of team.players) names.push(p.name);
  }
  return names;
}

export function getBowlerIds(teamCode) {
  const team = TEAMS[teamCode];
  if (!team) return [];
  // positions 7 to 11 (indices 6 to 10)
  return team.players.slice(6).map((p) => p.id);
}
