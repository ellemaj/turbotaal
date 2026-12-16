import CanvasRenderer from '../CanvasRenderer.js';
import KeyListener from '../KeyListener.js';
import Vector2 from '../Vector2.js';
import Racetrack1 from './Racetrack1.js';
import Racetrack2 from './Racetrack2.js';
import Racetrack3 from './Racetrack3.js';
import SceneStart from './SceneStart.js';
import Scene, { Rect } from './Scene.js';
import PlayerData from '../data/PlayerData.js';

export default class SceneTrackSelection extends Scene {
  // Number of TurboCups needed to unlock the racetrack
  private readonly TRACK_REQUIREMENTS: number[] = [0, 5, 10];

  private raceTrack1: boolean;

  private raceTrack2: boolean;

  private raceTrack3: boolean;

  private goBack: boolean;

  private racetrack1Button: HTMLImageElement;

  private racetrack2Button: HTMLImageElement;

  private racetrack3Button: HTMLImageElement;

  private logoScale: number;

  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement) {
    super(boardSize, canvas);
    this.raceTrack1 = false;
    this.raceTrack2 = false;
    this.raceTrack3 = false;
    this.goBack = false;

    this.background = CanvasRenderer.loadNewImage('./assets/backgrounds/trackselection.png');
    this.racetrack1Button = CanvasRenderer.loadNewImage('./assets/buttons/racetrack1.png');
    this.racetrack2Button = CanvasRenderer.loadNewImage('./assets/buttons/racetrack2.png');
    this.racetrack3Button = CanvasRenderer.loadNewImage('./assets/buttons/racetrack3.png');

    this.logoScale = 0.4;
    this.scale = 0.35;

    this.showBackButton = true;
  }

  private isTrackUnlocked(index: number): boolean {
    const required: number | undefined = this.TRACK_REQUIREMENTS[index];
    if (required === undefined) {
      return false;
    }
    return PlayerData.getTurboCups() >= required;
  }

  /**
   * Gives the area of a racetrack button, below the logo
   *
   * @param index the racetrack button (0, 1 or 2)
   * @returns Rect
   */
  private getTrackButtonRect(index: number): Rect {
    const gap: number = 60; // room between the buttons
    const logoHeight: number = this.logo.height * this.logoScale;
    const width: number = this.racetrack1Button.width * this.scale;
    const height: number = this.racetrack1Button.height * this.scale;
    const totalWidth: number = 3 * width + 2 * gap;

    return {
      x: this.canvas.width / 2 - totalWidth / 2 + index * (width + gap),
      y: this.canvas.height * 0.06 + logoHeight + 130,
      width,
      height,
    };
  }

  // Unlocked buttons are hovered when the mouse is over them right now
  private isTrackHovered(index: number): boolean {
    return this.isTrackUnlocked(index) && this.isMouseOver(this.getTrackButtonRect(index));
  }

  /**
   * Goes to the racetrack when the right key is pressed
   *
   * @param keyListener Looks if the key is being pressed
   */
  public override processInput(keyListener: KeyListener): void {
    if (keyListener.keyPressed(KeyListener.KEY_1)) {
      this.raceTrack1 = true;
    } else if (keyListener.keyPressed(KeyListener.KEY_2) && this.isTrackUnlocked(1)) {
      this.raceTrack2 = true;
    } else if (keyListener.keyPressed(KeyListener.KEY_3) && this.isTrackUnlocked(2)) {
      this.raceTrack3 = true;
    } else if (keyListener.keyPressed(KeyListener.KEY_ESC)) {
      this.goBack = true;
    }

    this.updateBackButton();

    // Mouseclick. The back button is drawn on top of track 1, so it wins when both are hit
    if (this.mouseClicked && !this.backClicked) {
      if (this.isTrackHovered(0)) {
        this.raceTrack1 = true;
      } else if (this.isTrackHovered(1)) {
        this.raceTrack2 = true;
      } else if (this.isTrackHovered(2)) {
        this.raceTrack3 = true;
      }
    }
  }

  /**
   * Update the trackselection-scene
   */
  public override update(): void {
    if (this.backClicked) {
      this.goBack = true;
      this.backClicked = false;
    }
  }

  public override getNextScene(): Scene | null {
    if (this.raceTrack1) {
      return new Racetrack1(this.boardSize, this.canvas);
    } else if (this.raceTrack2) {
      return new Racetrack2(this.boardSize, this.canvas);
    } else if (this.raceTrack3) {
      return new Racetrack3(this.boardSize, this.canvas);
    } else if (this.goBack) {
      return new SceneStart(this.boardSize, this.canvas);
    }
    return null;
  }

  /**
   * Render the things on the TrackSelection scene
   *
   * @param canvas the canvas it needs to be rendered on
   */
  public override render(canvas: HTMLCanvasElement): void {
    const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    // Render the background
    ctx.drawImage(this.background, 0, 0, canvas.width, canvas.height);

    const centerX: number = canvas.width / 2;

    ctx.textAlign = 'center';
    ctx.fillStyle = 'black';

    // Render the logo
    const activeLogo: HTMLImageElement =
      PlayerData.is67SkinActive() ? this.logo67 : this.logo;

    const logoWidth: number = this.logo.width * this.logoScale;
    const logoHeight: number = this.logo.height * this.logoScale;

    ctx.drawImage(
      activeLogo,
      centerX - logoWidth / 2,
      canvas.height * 0.06,
      logoWidth, logoHeight
    );

    // Render the racetrackbuttons
    const buttons: HTMLImageElement[] = [
      this.racetrack1Button,
      this.racetrack2Button,
      this.racetrack3Button,
    ];

    for (let i: number = 0; i < buttons.length; i++) {
      const rect: Rect = this.getTrackButtonRect(i);
      const unlocked: boolean = this.isTrackUnlocked(i);

      // Locked = transparent
      ctx.globalAlpha = unlocked ? 1 : 0.4;

      const img: HTMLImageElement | undefined = buttons[i];
      if (!img) {
        continue;
      }

      this.drawButton(ctx, img, rect, this.isTrackHovered(i));

      // Locked text
      if (!unlocked) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'white';
        ctx.font = '25px Arial';
        ctx.fillText(
          `${this.TRACK_REQUIREMENTS[i]} TurboCups nodig`,
          rect.x + rect.width / 2,
          rect.y + rect.height + 20
        );
      }

      ctx.globalAlpha = 1;
    }

    this.renderTurboCups(ctx);

    this.renderBackButton(ctx);
  }
}
