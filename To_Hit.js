(async () => {
  new Dialog({
    title: "To Hit Macro",
    content: `
      <form style="max-height:none; overflow:visible;">
        <div id="dice-groups">
          ${getNewGroupHTML(0)}
        </div>
        <button type="button" id="add-group" style="margin-top:10px;">+ Add Another Group</button>
      </form>
    `,
    buttons: {
      roll: {
        label: "Roll!",
        callback: async html => {
          const groups = html.find('.dice-group');
          const allRolls = [];
          let resultStrings = [];
          let totalHits = 0;
          for (let i = 0; i < groups.length; i++) {
            const group = $(groups[i]);
            const numDice = parseInt(group.find('.numDice').val());
            const mod = -parseInt(group.find('.modifier').val());

            if (isNaN(numDice) || numDice < 1) continue;

            let threshold = 4 + mod;
            if (threshold < 1 || threshold > 6) threshold = 7;

            const rolls = [];
            for (let j = 0; j < numDice; j++) {
              const roll = await new Roll("1d6").roll({ async: true });
              rolls.push(roll.total);
            }

            allRolls.push({ rolls, threshold, mod, index: i });

            const hits = rolls.filter(r => r >= threshold);
            totalHits += hits.length;
            resultStrings.push(`
              <div class="result-group" data-group="${i}">
              Attack ${i + 1}: <b>${numDice}</b>d6, Modifier: <b>${mod <= 0 ? "+" : ""}${-mod}</b><br> Hits On: <b>${threshold <= 6 ? threshold : "None"}+</b><br>
              Rolls: [${rolls.map((r, idx) => r >= threshold ? `<span>${r}</span>` : `<a class="reroll-die" data-group="${i}" data-index="${idx}" style="color:red; cursor:pointer;" title="Click to reroll">${r}</a>`).join(", ")}]<br>
              Hits: [${hits.join(", ")}] <b>(${hits.length})</b>
              </div><br>
            `);
          }
          resultStrings.push(`<hr><b>Total Hits:</b> ${totalHits}`);
          const getContent = () => resultStrings.join("");

          const msg = await ChatMessage.create({
            user: game.user._id,
            speaker: ChatMessage.getSpeaker(),
            content: getContent()
          });

          //AudioHelper.play({ src: "sounds/dice.wav", volume: 0.8, autoplay: true, loop: false }, true);

          Hooks.on("renderChatMessage", (message, html) => {
            if (message.id !== msg.id) return;

            html.find(".reroll-die").click(async function () {
              const groupIndex = parseInt(this.dataset.group);
              const dieIndex = parseInt(this.dataset.index);
              const group = allRolls[groupIndex];

              const newRoll = await new Roll("1d6").roll({ async: true });
              ui.notifications.info(`Rerolled: was ${group.rolls[dieIndex]}, now ${newRoll.total}`);
              group.rolls[dieIndex] = newRoll.total;

              const hits = group.rolls.filter(r => r >= group.threshold);
              resultStrings[groupIndex] = `
                <div class="result-group" data-group="${groupIndex}">
                Attack ${groupIndex + 1}: <b>${group.rolls.length}</b>d6, Modifier: <b>${group.mod <= 0 ? "+" : ""}${-group.mod}</b><br>Hits On: <b>${group.threshold <= 6 ? group.threshold : "None"}+</b><br>
                Rolls: [${group.rolls.map((r, idx) => r >= group.threshold ? `<span>${r}</span>` : `<a class="reroll-die" data-group="${groupIndex}" data-index="${idx}" style="color:red; cursor:pointer;" title="Click to reroll">${r}</a>`).join(", ")}]<br>
                Hits: [${hits.join(", ")}] <b>(${hits.length})</b>
                </div><br>
              `;
                
                let totalHits = allRolls.reduce((sum, g) => {
                return sum + g.rolls.filter(r => r >= g.threshold).length;
                }, 0);
                resultStrings = resultStrings.filter(str => !str.includes("Total Hits:"));
                // Rebuild full content with new total
                const updatedContent = resultStrings.join("") + `<hr><b>Total Hits:</b> ${totalHits}`;
              await msg.update({ content: updatedContent });
            });
          });
        }
      },
      cancel: {
        label: "Cancel"
      }
    },
    default: "roll",
    render: html => {
        html.closest(".dialog").css({
        "max-height": "none",
        "overflow": "visible"
    });
      html.find('#add-group').click(function () {
        const newIndex = html.find('.dice-group').length;
        html.find('#dice-groups').append(getNewGroupHTML(newIndex));
      });
    }
  }).render(true);

  
  function getNewGroupHTML(index) {
    return `
      <div class="form-group dice-group" data-index="${index}" style="margin-bottom:10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">
        <label>Group ${index + 1}</label><br>
        <label>Number of d6s:</label>
        <input type="number" class="numDice" value="1" min="1" style="width:50px; text-align:center;" />
        <label>Modifier:</label>
        <input type="number" class="modifier" value="0" style="width:50px; text-align:center;" />
      </div>
    `;
  }
})();