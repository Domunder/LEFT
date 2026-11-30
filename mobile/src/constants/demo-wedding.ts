/**
 * The wedding in Landing's demo phone (2026-11-30, the user: "the other
 * wedding that looks good") — "Lena & Tom", the website's own demo album
 * (`web/src/store/lena-tom.ts`), sixteen of its 22 prints at 720 px, already
 * graded with the golden look. Credits: `assets/images/demo-wedding/CREDITS.md`.
 *
 * The blurhashes are what the app would store at upload: the gallery's hidden
 * tiles show them before the reveal, exactly as for a real moment.
 */

export type DemoPrint = {
  id: string;
  source: number;
  by: string;
  blurhash: string;
  /** The two the demo's camera "takes": sharp before the reveal, like own photos. */
  mine: boolean;
};

/** The event image: the kiss on the hill. */
export const DEMO_COVER: number = require('../../assets/images/demo-wedding/05-mia.jpg');

const SHOT_1: number = require('../../assets/images/demo-wedding/06-jonas.jpg');
const SHOT_2: number = require('../../assets/images/demo-wedding/12-lukas.jpg');

/** What the camera scene looks at: its two shots, then where it points next. */
export const DEMO_VIEWFINDER: readonly number[] = [
  SHOT_1,
  SHOT_2,
  require('../../assets/images/demo-wedding/13-mia.jpg'),
];

/** The album's first fifteen, in grid order: five rows, so the grid runs on past the screen's edge. */
export const DEMO_PRINTS: readonly DemoPrint[] = [
  { id: 'demo-1', source: SHOT_1, by: 'Jonas', blurhash: 'dyLp]St7bH%1~pofayR+IpR*RjafIVoef6oej[j[t6a}', mine: true },
  { id: 'demo-2', source: SHOT_2, by: 'Jonas', blurhash: 'dPF=NzbFNHtR~Bof%Lofxut7t8js_2s.S4t7-:R*xtt7', mine: true },
  { id: 'demo-3', source: require('../../assets/images/demo-wedding/13-mia.jpg'), by: 'Mia', blurhash: 'd-KdM2RjWBs:~VWBWCazofWBa}WVRPR+ayofIpj[azj[', mine: false },
  { id: 'demo-4', source: require('../../assets/images/demo-wedding/03-jonas.jpg'), by: 'Sara', blurhash: 'd7L3ucIUMdpwAe0LH?Ek0g~U,=-oVrR-xaMxQ-o#O?M{', mine: false },
  { id: 'demo-5', source: require('../../assets/images/demo-wedding/17-anna.jpg'), by: 'Anna', blurhash: 'd$HLI;t6WCj[~VayWBof-:j[f6ofxat6a|WVM{a|WVay', mine: false },
  { id: 'demo-6', source: require('../../assets/images/demo-wedding/15-lukas.jpg'), by: 'Lukas', blurhash: 'dFGkdm~B004:0Ls:?GkBS~WV%0%2?F-oWqRjxZ%1xaNH', mine: false },
  { id: 'demo-7', source: require('../../assets/images/demo-wedding/20-mia.jpg'), by: 'Mia', blurhash: 'd7C=||Rk00_200%L~U4o00IW^%^*.7VsD*of?HJT57IU', mine: false },
  { id: 'demo-8', source: require('../../assets/images/demo-wedding/10-lukas.jpg'), by: 'Anna', blurhash: 'dCNl@|~V.7?a.7IAj?V@9^x]VtRQ~pbbE2IVWFRPbvRj', mine: false },
  { id: 'demo-9', source: require('../../assets/images/demo-wedding/22-anna.jpg'), by: 'Anna', blurhash: 'dkH_C}~UE29aM{M|kCt6R*oexat7bbofV[aeE2M|NGWC', mine: false },
  { id: 'demo-10', source: require('../../assets/images/demo-wedding/04-mia.jpg'), by: 'Mia', blurhash: 'dMFFZ-%LNcNH~pt7xZ%14:t7V[WC9GRjR*Rkt6Rjt6oe', mine: false },
  { id: 'demo-11', source: require('../../assets/images/demo-wedding/09-jonas.jpg'), by: 'Sara', blurhash: 'dEG*NA^j0L-TIp~U_1E2.7%Lw]NHoz-oShRjt7kBoft6', mine: false },
  { id: 'demo-12', source: require('../../assets/images/demo-wedding/14-anna.jpg'), by: 'Anna', blurhash: 'dtJHN#a{M|j[~VayoKoe%gj[j[j[xuofR*WVWCbHoLj[', mine: false },
  { id: 'demo-13', source: require('../../assets/images/demo-wedding/01-sara.jpg'), by: 'Sara', blurhash: 'deMZgYxaxtxZ~pt6ofazbcWCWWj[%Mj[t6js-;j[oyfQ', mine: false },
  { id: 'demo-14', source: require('../../assets/images/demo-wedding/19-mia.jpg'), by: 'Mia', blurhash: 'dAH-Y#-:00MdTeSh~AD*%M%Lt7%1IVt6%foy9GRQ%MtR', mine: false },
  { id: 'demo-15', source: require('../../assets/images/demo-wedding/21-lukas.jpg'), by: 'Lukas', blurhash: 'dDIg#}-601024:My-og400~V-oR*VsxZkWs.IpsStQRj', mine: false },
];
