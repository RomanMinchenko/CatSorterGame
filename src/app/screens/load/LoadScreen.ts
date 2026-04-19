import { animate } from "motion";
import type { ObjectTarget } from "motion/react";
import { Container } from "pixi.js";
import { Label } from "../../ui/Label";

export class LoadScreen extends Container {
  public static assetBundles = ["gameplay", "ui", "bg", "cta"];

  private text!: Label;

  constructor() {
    super();
  }

  public resize(width: number, height: number) {
    this.text.position.set(width * 0.5, height * 0.5);
  }

  public async show() {
    this.alpha = 1;
  }

  public async hide() {
    await animate(this, { alpha: 0 } as ObjectTarget<this>, {
      duration: 0.3,
      ease: "linear",
      delay: 1,
    });
  }

  public prepare() {
    this.initText();
  }

  private initText() {
    const text = this.text = new Label({
        text: "Loading...",
        style: {
          fill: 0x4a4a4a,
          fontSize: 36,
        },
    });
    text.anchor.set(0.5);
    this.addChild(text);
  }
}
