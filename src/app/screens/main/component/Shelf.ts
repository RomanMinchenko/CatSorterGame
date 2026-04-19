import { Sprite, Texture } from "pixi.js";
import { getShelfFrameNameByColor } from "../../../utils/getFrameNameByColor";

export default class Shelf extends Sprite {
  public isEmpty = true;
  private color: string;

  constructor(color: string) {
    const frameName = getShelfFrameNameByColor(color);
    super({
      texture: Texture.from(frameName),
      anchor: 0.5,
      scale: 1.4,
    });

    this.color = color;
  }

  public getColor(): string {
    return this.color;
  }
}
