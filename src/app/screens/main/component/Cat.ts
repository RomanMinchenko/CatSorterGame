import { animate } from "motion";
import { Sprite, Texture } from "pixi.js";
import Shelf from "./Shelf";
import { GameEventType } from "../../../events/GameEvents";
import { TCatState } from "../../../core/types";
import EventManager from "../../../../engine/utils/EventManager";
import { ECatState } from "../../../core/enums";
import { getCatFrameNameByColor } from "../../../utils/getFrameNameByColor";

export default class Cat extends Sprite {
  private shelf: Shelf | null = null;
  private state: TCatState = ECatState.IDLE;
  private catColor: string;

  constructor(catColor: string) {
    const frameName = getCatFrameNameByColor(catColor, ECatState.IDLE);
    super({
      texture: Texture.from(frameName),
      anchor: 0.5,
      pivot: { x: 0, y: 20 },
      scale: 0.7,
    });

    this.catColor = catColor;
    this.initListen();
  }

  public getColor(): string {
    return this.catColor;
  }

  public getShelf(): Shelf | null {
    return this.shelf;
  }

  public setState(newState: TCatState) {
    this.state = newState;
    const frameNameByState = getCatFrameNameByColor(this.catColor, newState);
    this.texture = Texture.from(frameNameByState);
  }

  public getState(): TCatState {
    return this.state;
  }

  public async setToShelf(shelf: Shelf, animate: boolean = true): Promise<void> {
    const { x, y } = shelf;
    if (animate) {
      await this.animateArcMoveTo(x, y);
    } else {
      this.x = x;
      this.y = y;
    }

    this.removeFromShelf();
    this.shelf = shelf;
    shelf.isEmpty = false;
  }

  public removeFromShelf() {
    if (this.shelf) {
      this.shelf.isEmpty = true;
      this.shelf = null;
    }
  }

  private animateArcMoveTo(x: number, y: number): Promise<void> {
    return new Promise((resolve) => {
      const obj = { t: 0 };
      const startX = this.x;
      const startY = this.y;

      const arcHeight = 300;
      const midX = (startX + x) / 2;
      const midY = Math.min(startY, y) - arcHeight;

      this.changeState(ECatState.SELECT);

      animate(
        obj,
        { t: 1 },
        {
          duration: 0.5,
          ease: "easeInOut",
          onUpdate: () => {
            const t = obj.t;
            const oneMinusT = 1 - t;
            this.x = oneMinusT * oneMinusT * startX + 2 * oneMinusT * t * midX + t * t * x;
            this.y = oneMinusT * oneMinusT * startY + 2 * oneMinusT * t * midY + t * t * y;
          },
          onComplete: () => {
            this.changeState(ECatState.IDLE);
            resolve();
          }
        }
      );
    });
  }

  private changeState(newState: TCatState) {
    this.state = newState;
    const frameNameByState = getCatFrameNameByColor(this.catColor, newState);
    this.texture = Texture.from(frameNameByState);
  }

  private initListen() {
    this.interactive = true;
    this.on("pointerdown", () => {
      this.onCatClicked();
    });
  }

  private onCatClicked() {
    if (this.state === ECatState.IDLE) {
      EventManager.getInstance().emit(GameEventType.CAT_CLICKED, { cat: this });
    }
  }
}