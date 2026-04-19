import Cat from "../screens/main/component/Cat";

export enum GameEventType {
  CAT_CLICKED = "catClicked",
  ALL_CATS_ASLEEP = "allCatsAsleep",
  CTA_BUTTON_PRESSED = "ctaButtonPressed",
}

export interface GameEventPayload {
  [GameEventType.CAT_CLICKED]: { cat: Cat };
  [GameEventType.ALL_CATS_ASLEEP]: void;
  [GameEventType.CTA_BUTTON_PRESSED]: void;
}
