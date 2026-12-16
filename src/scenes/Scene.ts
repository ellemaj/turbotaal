import KeyListener from '../KeyListener.js';
import MouseListener, { MouseCoordinates } from '../MouseListener.js';
import CanvasRenderer from '../CanvasRenderer.js';
import Vector2 from '../Vector2.js';
import PlayerData from '../data/PlayerData.js';

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default abstract class Scene{
  protected boardSize: Vector2;

  protected background: HTMLImageElement;

  protected walter: HTMLImageElement;

  protected cheeta: HTMLImageElement;

  protected scale: number;

  protected canvas: HTMLCanvasElement;

  // Mouse state of the current frame, set by handleInput
  protected mousePosition: MouseCoordinates = { x: 0, y: 0 };

  protected mouseClicked: boolean = false;

  protected turboToken: HTMLImageElement;

  protected turboCup: HTMLImageElement;

  protected logo: HTMLImageElement;

  protected logo67: HTMLImageElement;

  protected backButton: HTMLImageElement;

  protected tutorialButton: HTMLImageElement;

  protected backScale: number;

  protected showBackButton: boolean = false;

  protected isBackHover: boolean = false;

  protected backClicked: boolean = false;

  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement) {
    this.boardSize = boardSize;
    this.background = new Image();
    this.walter = CanvasRenderer.loadNewImage('./assets/sprites/wasbeer1.png');
    this.cheeta = CanvasRenderer.loadNewImage('./assets/sprites/cheetah1.png');
    this.scale = 1;
    this.canvas = canvas;
    this.turboToken = CanvasRenderer.loadNewImage('./assets/sprites/turbotoken.png');
    this.turboCup = CanvasRenderer.loadNewImage('./assets/sprites/turbocup.png');
    this.logo = CanvasRenderer.loadNewImage('./assets/logo.png');
    this.logo67 = CanvasRenderer.loadNewImage('./assets/logo67.png');
    this.backButton = CanvasRenderer.loadNewImage('./assets/buttons/back.png');
    this.tutorialButton = CanvasRenderer.loadNewImage('./assets/buttons/tutorial.png');
    this.backScale = 1;
  }

  /**
   * Reads the mouse once per frame, then lets the scene process its input.
   * buttonPressed() only returns true on its first call per click, so the
   * buttons of a scene must share this one result instead of asking themselves.
   *
   * @param keyListener the keylistener of the game
   * @param mouseListener the mouselistener of the game
   */
  public handleInput(keyListener: KeyListener, mouseListener: MouseListener): void {
    this.mousePosition = mouseListener.getMousePosition();
    this.mouseClicked = mouseListener.buttonPressed(MouseListener.BUTTON_LEFT);
    this.processInput(keyListener);
  }

  protected abstract processInput(keyListener: KeyListener): void;

  public abstract update(delta: number): void;

  public abstract getNextScene(): Scene | null;

  public abstract render(canvas: HTMLCanvasElement): void;

  /**
   ****** Back button ******
   * Use and render the goBack button in any scene
   ***
   * In the constructor of the scene: this.showBackButton = true; (For scaling; this.backScale = ..)
   ***
   * In processInput: this.updateBackButton();
   ***
   * In render: this.renderBackButton(ctx);
   ***
   * In update:
   * if (this.backClicked) { this.goBack = true; this.backClicked = false; }
   ***
   * @returns Rect
   */
  protected getBackButtonRect(): Rect {
    const padding: number = 20;
    const width: number = this.backButton.width * this.backScale;
    const height: number = this.backButton.height * this.backScale;

    return {
      x: padding,
      y: this.canvas.height - height - padding,
      width,
      height,
    };
  }

  protected updateBackButton(): void {
    if (!this.showBackButton) {
      return;
    }

    this.isBackHover = this.isMouseOver(this.getBackButtonRect());

    if (this.mouseClicked && this.isBackHover) {
      this.backClicked = true;
    }
  }

  protected renderBackButton(ctx: CanvasRenderingContext2D): void {
    if (!this.showBackButton) {
      return;
    }

    this.drawButton(ctx, this.backButton, this.getBackButtonRect(), this.isBackHover);
  }

  /**
   * Gives the area of the tutorial button in the bottom right corner
   *
   * @returns Rect
   */
  protected getTutorialButtonRect(): Rect {
    const margin: number = 30;
    const width: number = this.tutorialButton.width;
    const height: number = this.tutorialButton.height;

    return {
      x: this.canvas.width - width - margin,
      y: this.canvas.height - height - margin,
      width,
      height,
    };
  }

  /**
   * Draws the amount of TurboTokens in the top right corner
   *
   * @param ctx the context to draw on
   * @param y the top of the counter
   */
  protected renderTurboTokens(ctx: CanvasRenderingContext2D, y: number = 20): void {
    this.renderCounter(ctx, this.turboToken, PlayerData.getTurboTokens(), y);
  }

  /**
   * Draws the amount of TurboCups in the top right corner
   *
   * @param ctx the context to draw on
   * @param y the top of the counter
   */
  protected renderTurboCups(ctx: CanvasRenderingContext2D, y: number = 20): void {
    this.renderCounter(ctx, this.turboCup, PlayerData.getTurboCups(), y);
  }

  private renderCounter(
    ctx: CanvasRenderingContext2D,
    icon: HTMLImageElement,
    amount: number,
    y: number
  ): void {
    const iconSize: number = 32;

    ctx.drawImage(icon, this.canvas.width - 120, y, iconSize, iconSize);

    ctx.font = '24px Arial';
    ctx.fillStyle = 'white';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(amount.toString(), this.canvas.width - 80, y + 5);
  }

  /**
   * Checks if the mouse is inside the given area
   *
   * @param rect the area of the button
   * @returns true when the mouse is over the area
   */
  protected isMouseOver(rect: Rect): boolean {
    const mouse: MouseCoordinates = this.mousePosition;

    return mouse.x >= rect.x &&
      mouse.x <= rect.x + rect.width &&
      mouse.y >= rect.y &&
      mouse.y <= rect.y + rect.height;
  }

  /**
   * Draws a button that grows and shows a pointer cursor while hovered
   *
   * @param ctx the context to draw on
   * @param image the button image
   * @param rect the area of the button without hover
   * @param hovered whether the mouse is over the button
   */
  protected drawButton(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    rect: Rect,
    hovered: boolean
  ): void {
    const scale: number = hovered ? 1.1 : 1;
    const w: number = rect.width * scale;
    const h: number = rect.height * scale;

    // Grow from the center, so the button stays in place
    ctx.drawImage(
      image,
      rect.x - (w - rect.width) / 2,
      rect.y - (h - rect.height) / 2,
      w,
      h
    );

    // BaseGame resets the cursor every frame, so it only stays a pointer while hovered
    if (hovered) {
      this.canvas.style.cursor = 'pointer';
    }
  }
};
