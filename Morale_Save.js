(async () => {
  new Dialog({
    title: "Roll d6s with Modifier",
    content: `
      <form>
        <div class="form-group">
          <label>Number of d6s to roll:</label>
          <input type="number" id="numDice" value="1" min="1" style="width:50px; text-align: center;" />
        </div>
        <div class="form-group">
          <label>Morale Save(affects success threshold):</label>
          <input type="number" id="modifier" value="5" style="width:50px; text-align: center;" />
        </div>
      </form>
    `,
    buttons: {
      roll: {
        label: "Roll!",
        callback: async html => {
          const numDice = parseInt(html.find('#numDice').val());
          const mod = parseInt(html.find('#modifier').val());

          if (isNaN(numDice) || numDice < 1) {
            ui.notifications.warn("Please enter a valid number of dice.");
            return;
          }

          // Calculate threshold
          let threshold = mod;
           // No possible success

          const rolls = [];
          for (let i = 0; i < numDice; i++) {
            const roll = await new Roll("1d6").roll({async: true});
            rolls.push(roll.total);
          }
          const getRollHTML = () => {
            return rolls.map((r, i) => {
              if (r >= threshold) return `<span>${r}</span>`;
              return `<a class="reroll-die" data-index="${i}" style="color:red; cursor:pointer;" title="Click to reroll">${r}</a>`;
            }).join(", ");
          };

          const getSuccesses = () => rolls.filter(r => r >= threshold);
          const getFailures = () => rolls.filter(r => r < threshold);
          const getContent = () => `
            [[|Morale Save : <b>${mod <= 0 ? "+" : ""}${mod}+</b>|]]<br>
            Rolled <b>${numDice}</b>d6 <br>
            Saves:<b> ${threshold <= 6 ? threshold : "No possible successes"}+</b><br>
            [${getRollHTML()}]<br>
            <b>Successes:</b> <br>[${getSuccesses().join(", ")}] <b>(${getSuccesses().length}</b>)<br>
            <b>Damage Taken: <br> (${getFailures().length}</b>)
            
          `;

          const msg = await ChatMessage.create({
            user: game.user._id,
            speaker: ChatMessage.getSpeaker(),
            content: getContent()
          });

          //AudioHelper.play({ src: "sounds/dice.wav", volume: 0.8, autoplay: true, loop: false }, true);
7
          Hooks.on("renderChatMessage", (message, html) => {
            if (message.id !== msg.id) return; // Make sure we're updating the right message

            html.find(".reroll-die").click(async function () {
              const index = parseInt(this.dataset.index);
              const newRoll = await new Roll("1d6").roll({ async: true });
              ui.notifications.info(`Rerolled die: was ${rolls[index]}, now ${newRoll.total}`);
              rolls[index] = newRoll.total;

              // Update message content in-place
              await msg.update({ content: getContent() });
            });
          });
        }
      },
      cancel: {
        label: "Cancel"
      }
    },
    default: "roll"
  }).render(true);
})();