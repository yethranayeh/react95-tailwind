import type { ThemeData } from './themeTypes';
import { aiee } from './themes/aiee';
import { ash } from './themes/ash';
import { azureOrange } from './themes/azureOrange';
import { bee } from './themes/bee';
import { blackAndWhite } from './themes/blackAndWhite';
import { blue } from './themes/blue';
import { brick } from './themes/brick';
import { candy } from './themes/candy';
import { cherry } from './themes/cherry';
import { coldGray } from './themes/coldGray';
import { counterStrike } from './themes/counterStrike';
import { darkTeal } from './themes/darkTeal';
import { denim } from './themes/denim';
import { eggplant } from './themes/eggplant';
import { fxDev } from './themes/fxDev';
import { highContrast } from './themes/highContrast';
import { honey } from './themes/honey';
import { hotChocolate } from './themes/hotChocolate';
import { hotdogStand } from './themes/hotdogStand';
import { lilac } from './themes/lilac';
import { lilacRoseDark } from './themes/lilacRoseDark';
import { maple } from './themes/maple';
import { marine } from './themes/marine';
import { matrix } from './themes/matrix';
import { millenium } from './themes/millenium';
import { modernDark } from './themes/modernDark';
import { molecule } from './themes/molecule';
import { monochrome } from './themes/monochrome';
import { ninjaTurtles } from './themes/ninjaTurtles';
import { olive } from './themes/olive';
import { original } from './themes/original';
import { pamelaAnderson } from './themes/pamelaAnderson';
import { peggysPastels } from './themes/peggysPastels';
import { plum } from './themes/plum';
import { polarized } from './themes/polarized';
import { powerShell } from './themes/powerShell';
import { rainyDay } from './themes/rainyDay';
import { raspberry } from './themes/raspberry';
import { redWine } from './themes/redWine';
import { rose } from './themes/rose';
import { seawater } from './themes/seawater';
import { shelbiTeal } from './themes/shelbiTeal';
import { slate } from './themes/slate';
import { solarizedDark } from './themes/solarizedDark';
import { solarizedLight } from './themes/solarizedLight';
import { spruce } from './themes/spruce';
import { stormClouds } from './themes/stormClouds';
import { theSixtiesUSA } from './themes/theSixtiesUSA';
import { tokyoDark } from './themes/tokyoDark';
import { toner } from './themes/toner';
import { tooSexy } from './themes/tooSexy';
import { travel } from './themes/travel';
import { vaporTeal } from './themes/vaporTeal';
import { vermillion } from './themes/vermillion';
import { violetDark } from './themes/violetDark';
import { vistaesqueMidnight } from './themes/vistaesqueMidnight';
import { water } from './themes/water';
import { white } from './themes/white';
import { windows1 } from './themes/windows1';
import { wmii } from './themes/wmii';

export const themes = {
  aiee,
  ash,
  azureOrange,
  bee,
  blackAndWhite,
  blue,
  brick,
  candy,
  cherry,
  coldGray,
  counterStrike,
  darkTeal,
  denim,
  eggplant,
  fxDev,
  highContrast,
  honey,
  hotChocolate,
  hotdogStand,
  lilac,
  lilacRoseDark,
  maple,
  marine,
  matrix,
  millenium,
  modernDark,
  molecule,
  monochrome,
  ninjaTurtles,
  olive,
  original,
  pamelaAnderson,
  peggysPastels,
  plum,
  polarized,
  powerShell,
  rainyDay,
  raspberry,
  redWine,
  rose,
  seawater,
  shelbiTeal,
  slate,
  solarizedDark,
  solarizedLight,
  spruce,
  stormClouds,
  theSixtiesUSA,
  tokyoDark,
  toner,
  tooSexy,
  travel,
  vaporTeal,
  vermillion,
  violetDark,
  vistaesqueMidnight,
  water,
  white,
  windows1,
  wmii,
} as const satisfies Record<string, ThemeData>;

export type ThemeName = keyof typeof themes;
