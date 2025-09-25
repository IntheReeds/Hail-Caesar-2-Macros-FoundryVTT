(async () => {
  const tableName = "Hand-to-Hand Break"; 
  const table = game.tables.getName(tableName);
  if (!table) return ui.notifications.error(`Table "${tableName}" not found.`);

  new Dialog({
    title: "Roll with Modifier",
    content: `
      <form>
        <div class="form-group">
          <label>Modifier (e.g., -2, +3):</label>
          <input type="number" id="mod" value="0" style="width:60px; text-align:center;" />
        </div>
      </form>
    `,
    buttons: {
      roll: {
        label: "Roll!",
        callback: async html => {
          const mod = parseInt(html.find("#mod").val()) || 0;
          const roll = await new Roll("2d6").roll({async: true});
          let total = roll.total + mod;
          if (total > 12) {
            total = 12;
          }
          else if (total < 2) {
            total = 2;  
          }

          // Output the roll result
          const msg = `Rolled ${roll.formula} : <b>${roll.total}</b> + (${mod >= 0 ? "+" : ""}${mod}) = <b>${total}</b>`;
          await ChatMessage.create({
            speaker: ChatMessage.getSpeaker(),
            content: msg
          });
        // AudioHelper.play({src: "sounds/dice.wav", volume: 0.8, autoplay: true, loop: false}, true);
          //adjusted total draw
          const result = await table.getResultsForRoll(total);
          if (result.length > 0) {
            table.draw({roll: new Roll(`${total}`)}); 
          } else {
            ui.notifications.warn(`No matching result for total: ${total}`);
          }
        }
      },
      cancel: {
        label: "Cancel"
      }
    },
    default: "roll"
  }).render(true);
})();