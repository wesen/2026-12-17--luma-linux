// While somebody reads the title and chooses a floor, the card has nothing to do. So the title asks it for the programs of a whole floor already: parts, plants, casts and the land. A card needs some seconds for them, and it does this beside everything else.
// Every floor has the same ones, because the program of the land knows all soils of the building (charted.js). When the title goes, they stay on the card (stage.js, hang).
import { grownTexts } from './planted.js'
import { landTexts } from './charted.js'
import { CUT } from './whorl.js'

export const foresee = stage => stage.bare && !stage.foreseen ? stage.askFor([stage.partTexts, ...grownTexts(stage.bare, stage.dark.worn.casts), ...landTexts(stage.bare, CUT)]) : Promise.resolve()
