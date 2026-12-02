async function loadCSV(file) {
    const resp = await fetch(file);
    const text = await resp.text();
    const rows = text.trim().split("\n").map(r => r.split(","));
    const headers = rows.shift();
    return rows.map(r => Object.fromEntries(r.map((val, i) => [headers[i], val])));
}

function checkPrediction(pred, fixture) {
    const predTeam = pred.Prediction.toLowerCase();
    const homeScore = Number(fixture.HomeScore);
    const awayScore = Number(fixture.AwayScore);

    if (isNaN(homeScore) || isNaN(awayScore)) return "-";

    if (predTeam === "draw") return homeScore === awayScore ? "correct" : "wrong";
    if (predTeam === fixture.Home.toLowerCase()) return homeScore > awayScore ? "correct" : "wrong";
    if (predTeam === fixture.Away.toLowerCase()) return awayScore > homeScore ? "correct" : "wrong";

    return "wrong";
}

async function init(fixturesFile, predictionsFile) {
    const fixtures = await loadCSV(fixturesFile);
    const predictions = await loadCSV(predictionsFile);

    // Calculate outcome for each prediction
    predictions.forEach(p => {
        const f = fixtures.find(fx => fx.Gameweek === p.Gameweek && `${fx.Home} Vs ${fx.Away}` === p.Match);
        p.Outcome = f ? checkPrediction(p, f) : "-";
    });

    // Group fixtures by Gameweek
    const grouped = {};
    fixtures.forEach(f => {
        if (!grouped[f.Gameweek]) grouped[f.Gameweek] = [];
        grouped[f.Gameweek].push(f);
    });

    renderResults(grouped, predictions);
    renderFixtures(grouped, predictions);
    renderIndividualAndLeaderboard(predictions);
}

function renderResults(grouped, predictions) {
    let resultsHTML = "";
    for (let gw in grouped) {
        const games = grouped[gw];
        if (!games.some(g => g.HomeScore || g.AwayScore)) continue;

        resultsHTML += `<h3>Gameweek ${gw}</h3><table>
            <tr><th>Home</th><th>Score</th><th>Away</th><th>Predictions</th></tr>`;

        games.forEach(g => {
            if (!g.HomeScore && !g.AwayScore) return;

            const matchName = `${g.Home} Vs ${g.Away}`;
            const matchPreds = predictions.filter(p => p.Gameweek === gw && p.Match === matchName);

            let predText = matchPreds.map(p => {
                const cls = p.Outcome === "correct" ? "correct" : (p.Outcome === "wrong" ? "wrong" : "");
                return `<span class="${cls}">${p.Player}: ${p.Prediction} (${p.Outcome || "-"})</span>`;
            }).join("<br>");

            resultsHTML += `<tr>
                <td>${g.Home}</td>
                <td>${g.HomeScore || ""} - ${g.AwayScore || ""}</td>
                <td>${g.Away}</td>
                <td>${predText}</td>
            </tr>`;
        });

        resultsHTML += "</table>";
    }

    document.getElementById("results").innerHTML = resultsHTML || "<p>No results available yet.</p>";
}

function renderFixtures(grouped, predictions) {
    let upcomingHTML = "";
    let nextWeek = Object.keys(grouped).find(gw => grouped[gw].every(g => !g.HomeScore && !g.AwayScore));

    if (nextWeek) {
        upcomingHTML += `<h3>Gameweek ${nextWeek}</h3><table>
            <tr><th>Home</th><th>Vs</th><th>Away</th><th>Predictions</th></tr>`;

        grouped[nextWeek].forEach(g => {
            const matchName = `${g.Home} Vs ${g.Away}`;
            const matchPreds = predictions.filter(p => p.Gameweek === nextWeek && p.Match === matchName);
            const predText = matchPreds.map(p => `${p.Player}: ${p.Prediction}`).join("<br>");

            upcomingHTML += `<tr>
                <td>${g.Home}</td>
                <td>vs</td>
                <td>${g.Away}</td>
                <td>${predText}</td>
            </tr>`;
        });

        upcomingHTML += "</table>";
    } else {
        upcomingHTML = "<p>No upcoming fixtures found.</p>";
    }

    document.getElementById("fixtures").innerHTML = upcomingHTML;
}

function renderIndividualAndLeaderboard(predictions) {
    const players = [...new Set(predictions.map(p => p.Player))];
    let indivHTML = "";
    let leaderboardTotals = {};

    players.forEach(player => {
        const playerPreds = predictions.filter(p => p.Player === player);
        const weeks = [...new Set(playerPreds.map(p => p.Gameweek))].sort((a, b) => a - b);

        let totalPoints = 0;
        let nextAllowed = 1;

        indivHTML += `<div class="player-block"><h3>${player}</h3>
            <table><tr><th>Gameweek</th><th>Correct</th><th>Points</th><th>Allowed Next Week</th></tr>`;

        weeks.forEach(gw => {
            const weekPreds = playerPreds.filter(p => p.Gameweek === gw);
            const allCorrect = weekPreds.every(p => p.Outcome === "correct");
            const weekPoints = weekPreds.filter(p => p.Outcome === "correct").length;

            totalPoints += weekPoints;
            nextAllowed = allCorrect ? weekPreds.length + 1 : 1;
            nextAllowed = Math.min(nextAllowed, 10);

            indivHTML += `<tr>
                <td>${gw}</td>
                <td>${weekPreds.map(p => p.Outcome === "correct" ? "✅" : "❌").join(" ")}</td>
                <td>${weekPoints}</td>
                <td>${nextAllowed}</td>
            </tr>`;
        });

        indivHTML += `</table><p><strong>Total Points:</strong> ${totalPoints}</p></div>`;
        leaderboardTotals[player] = totalPoints;
    });

    document.getElementById("individualResults").innerHTML = indivHTML;

    let lbHTML = `<table><tr><th>Player</th><th>Total Points</th></tr>`;
    Object.entries(leaderboardTotals)
        .sort((a, b) => b[1] - a[1])
        .forEach(([player, points]) => {
            lbHTML += `<tr><td>${player}</td><td>${points}</td></tr>`;
        });
    lbHTML += "</table>";

    document.getElementById("leaderboard").innerHTML = lbHTML;
}
