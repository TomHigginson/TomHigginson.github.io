async function loadCSV(file) {
    const resp = await fetch(file);
    const text = await resp.text();
    const rows = text.trim().split("\n").map(r => r.split(","));
    const headers = rows.shift();
    return rows.map(r => Object.fromEntries(r.map((val, i) => [headers[i], val])));
}

// function getMatchOutcome(homeTeam, homeScore, awayTeam, awayScore) {
//     if (homeScore === "" || awayScore === "") return null;
//     const h = parseInt(homeScore, 10);
//     const a = parseInt(awayScore, 10);
//     if (h > a) return homeTeam;
//     if (h < a) return awayTeam;
//     return "draw";
// }

// async function displayResults() {
//     const fixtures = await loadCSV("fixtures.csv");
//     const predictions = await loadCSV("weekly_predictions_Bristol.csv");

//     const container = document.getElementById("results");
//     let html = "";
//     const weeks = [...new Set(fixtures.map(f => f.Gameweek))];

//     for (let gw of weeks) {
//         const games = fixtures.filter(f => f.Gameweek === gw);
//         if (games.every(g => g.HomeScore === "")) continue;

//         html += `<h3>Gameweek ${gw}</h3><ul>`;
//         for (let g of games) {
//             const matchName = `${g.Home} Vs ${g.Away}`;
//             const result = `${g.Home} ${g.HomeScore}-${g.AwayScore} ${g.Away}`;
//             const actual = getMatchOutcome(g.Home, g.HomeScore, g.Away, g.AwayScore);

//             html += `<li>${result}`;

//             // show predictions for this match
//             const preds = predictions.filter(p => p.Gameweek === gw && p.Match === matchName);
//             for (let p of preds) {
//                 const correct = (actual && p.Prediction === actual);
//                 const color = correct ? "green" : "red";
//                 if (actual) {
//                     html += `<br> &nbsp; ${p.Player}: <span style="color:${color}">${p.Prediction}</span>`;
//                 }
//             }
//             html += `</li>`;
//         }
//         html += "</ul>";
//     }
//     container.innerHTML = html;
// }

// async function displayLeaderboard() {
//     const fixtures = await loadCSV("fixtures.csv");
//     const predictions = await loadCSV("weekly_predictions_Bristol.csv");

//     let players = {};
//     const weeks = [...new Set(fixtures.map(f => f.Gameweek))];

//     for (let gw of weeks) {
//         const games = fixtures.filter(f => f.Gameweek === gw);
//         if (games.every(g => g.HomeScore === "")) continue; // no results yet

//         const weekPreds = predictions.filter(p => p.Gameweek === gw);
//         for (let player of new Set(weekPreds.map(p => p.Player))) {
//             const preds = weekPreds.filter(p => p.Player === player);
//             const anyWrong = preds.some(pr => {
//                 const game = games.find(g => `${g.Home} Vs ${g.Away}` === pr.Match);
//                 const actual = getMatchOutcome(g.Home, g.HomeScore, g.Away, g.AwayScore);
//                 return actual && actual !== pr.Prediction;
//             });

//             if (!(player in players)) {
//                 players[player] = { points: 0, nextGames: 1 };
//             }
//             if (anyWrong) {
//                 // wrong = 0 points, reset next week allowance to 1
//             } else {
//                 players[player].points += preds.length;
//                 players[player].nextGames = preds.length + 1;
//             }
//         }
//     }

//     let html = "<h2>Leaderboard</h2><table><tr><th>Player</th><th>Points</th><th>Next Week Picks</th></tr>";
//     for (let [player, stats] of Object.entries(players)) {
//         html += `<tr><td>${player}</td><td>${stats.points}</td><td>${stats.nextGames}</td></tr>`;
//     }
//     html += "</table>";
//     document.getElementById("leaderboard").innerHTML = html;
// }

function checkPrediction(pred, fixture) {
    const predTeam = pred.Prediction.toLowerCase();
    const homeScore = Number(fixture.HomeScore);
    const awayScore = Number(fixture.AwayScore);

    if (isNaN(homeScore) || isNaN(awayScore)) return "-"; // no result yet

    if (predTeam === "draw") {
        return homeScore === awayScore ? "correct" : "wrong";
    } else if (predTeam === fixture.Home.toLowerCase()) {
        return homeScore > awayScore ? "correct" : "wrong";
    } else if (predTeam === fixture.Away.toLowerCase()) {
        return awayScore > homeScore ? "correct" : "wrong";
    }
    return "wrong"; // fallback
}

