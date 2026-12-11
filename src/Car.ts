import CanvasItem from './CanvasItem.js';
import Vector2 from './Vector2.js';
import Grid from './Grid.js';
import PlayerData from './data/PlayerData.js';
import type { CarSkin } from './data/CarSkin.js';
import { getCarSkin } from './data/CarSkins.js';
import Health from './Health.js';
import { AnswerBox } from './data/Answerbox.js';
export default class Car extends CanvasItem {
  private rotation: number = -2;

  private speed: number = 0;

  private scale: number = 0.28; // Scaling for the car (0.28 is standard)

  private static readonly BASE_MAX_SPEED: number = 0.16;

  private static readonly BASE_TURN_SPEED: number = 4;

  private maxSpeed: number = Car.BASE_MAX_SPEED;

  public movingLeft: boolean = false;

  public movingRight: boolean = false;

  public movingUp: boolean = false;

  public movingDown: boolean = false;

  // A higher turnSpeed means slower steering
  private turnSpeed: number = Car.BASE_TURN_SPEED;

  public pitstopTriggered: boolean = false;

  private pitstopCollisionHandled: boolean = false;

  public resetPitstopFlags(): void {
    this.pitstopTriggered = false;
    this.pitstopCollisionHandled = false;
  }

  private position: Vector2;

  private previousPosition: Vector2;

  private health: Health;

  private hitAnswerIndex: number | null = null;

  private hitBoxShrink: number = 19.04;

  public constructor() {
    super();

    const skin: CarSkin = getCarSkin(PlayerData.getSkinIndex());
    this.image = skin.straight;

    this.position = new Vector2(0, 0);
    this.previousPosition = this.position.clone();
    this.rotation = 0;
    this.health = new Health;
  }

  public getPosition(): Vector2 {
    return this.position;
  }

  /**
   * Updates the car
   *
   * @param delta Elapsed time
   * @param canvas The canvas it needs to be rendered on
   */
  public update(delta: number,
    canvas: HTMLCanvasElement,
    grid: Grid,
    answerBoxes: AnswerBox[]): void {
    const skin: CarSkin = getCarSkin(PlayerData.getSkinIndex());

    // Change skins when steering
    if (this.movingLeft && !this.movingRight) {
      this.image = skin.left;
    } else if (this.movingRight && !this.movingLeft) {
      this.image = skin.right;
    } else {
      this.image = skin.straight;
    }

    // Handles movement for the car
    if (this.movingLeft && this.speed != 0) {
      this.rotation -= (Math.PI * (delta / this.turnSpeed) / 180);
      this.movingLeft = false;
    }
    if (this.movingRight && this.speed != 0) {
      this.rotation += (Math.PI * (delta / this.turnSpeed) / 180);
      this.movingRight = false;
    }
    if (this.movingUp && !this.movingDown) {
      this.speed += 0.005 * delta;
    } else {
      this.speed -= 0.0001 * delta;
      if (this.speed < 0) {
        this.speed = 0;
      }
    }
    if (this.movingDown) {
      if (this.speed <= 0) {
        this.speed -= 0.005 * delta;
      } else {
        this.speed -= 0.0005 * delta;
      }
    }

    if (this.speed > this.maxSpeed) {
      this.speed = this.maxSpeed;
    }
    this.previousPosition = this.position.clone();
    this.position.x -= Math.cos(this.rotation + Math.PI / 2) * this.speed * delta;
    this.position.y -= Math.sin(this.rotation + Math.PI / 2) * this.speed * delta;


    // car hitbox and tilesize consts.
    // These next lines are all to make the hitbox of the car more accurate
    const tileSize: number = grid.getTileSize();
    const carWidth: number = this.image.width * this.scale;
    const carHeight: number = this.image.height * this.scale;

    // gets the sides of the car
    const left: number = this.position.x;
    const right: number = this.position.x + carWidth;
    const top: number = this.position.y + this.hitBoxShrink;
    const bottom: number = this.position.y + carHeight - this.hitBoxShrink;

    // gets the sides of the tiles
    const leftTile: number = Math.floor(left / tileSize);
    const rightTile: number = Math.floor(right / tileSize);
    const topTile: number = Math.floor(top / tileSize);
    const bottomTile: number = Math.floor(bottom / tileSize);
   
    // check all tiles of which the car is currently colliding with for grass tiles
    let collision: boolean = false;
    for (let col: number = leftTile; col <= rightTile; col++) {
      for (let row: number = topTile; row <= bottomTile; row++) {
        if (grid.getCollision(col, row)) {
          collision = true;
          break;
        }
      }

      // Health calculations when collision is detected
      if (collision) {
        this.health.setColliding(true);
        this.health.updateHealth();
        this.health.setColliding(false);
        break;
      }
    }

    //sets your speed and position if you collide
    if (collision) {
      this.position = this.previousPosition.clone();
      this.speed = 0;
    }

    //check all tiles of which the car is currently colliding with for pitstop tiles
    let collisionpitstop: boolean = false;
    for (let col: number = leftTile; col <= rightTile; col++) {
      for (let row: number = topTile; row <= bottomTile; row++) {
        if (grid.getCollisionPitStop(col, row)) {
          collisionpitstop = true;
          break;
        }
      }
    }
    if (collisionpitstop && !this.pitstopCollisionHandled) {
      this.pitstopTriggered = true;
      this.pitstopCollisionHandled = true;
    } else if (!collisionpitstop) {
      this.pitstopCollisionHandled = false;
    }

    // Check collisions for the answerboxes
    this.hitAnswerIndex = null;
    for (const box of answerBoxes) {
      const boxLeft: number = box.x;
      const boxRight: number = box.x + box.width;
      const boxTop: number = box.y;
      const boxBottom: number = box.y + box.height;

      const intersects: boolean =
        left < boxRight &&
        right > boxLeft &&
        top < boxBottom &&
        bottom > boxTop;

      if (intersects) {
        this.hitAnswerIndex = box.index;
        break;
      }
    }
  }


  /**
   * Render the car
   *
   * @param canvas The canvas the car needs to be rendered on
   */
  public override render(canvas: HTMLCanvasElement): void {
    const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.save();

    ctx.translate(
      this.position.x + (this.image.width * this.scale) / 2,
      this.position.y + (this.image.height * this.scale) / 2
    );


    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

    ctx.drawImage(
      this.image,
      -(this.image.width / 2),
      -(this.image.height / 2)
    );

    ctx.restore();
  }

  public setScale(scale: number): void {
    this.scale = scale;
  }


  public setStartPosition(x: number, y: number, rotation: number): void {
    this.position.x = x;
    this.position.y = y;
    this.rotation = rotation;
    this.speed = 0;
  }

  // position if you click 'r'
  public resetPosition(canvas: HTMLCanvasElement): void {
    this.position.x = canvas.width * 0.5;
    this.position.y = canvas.height * 0.285;
    this.rotation = 1.085;
    this.speed = 0;
  }

  public getHealth(): Health {
    return this.health;
  }

  // Tile position for collision
  public getTilePosition(tileSize: number): { col: number; row: number } {
    return {
      col: Math.floor(this.position.x / tileSize),
      row: Math.floor(this.position.y / tileSize),
    };
  }

  /**
   * The answerbox the car drove through during the last update
   *
   * @returns the index of the answer (0, 1 or 2), or null when no box was hit
   */
  public getHitAnswerIndex(): number | null {
    return this.hitAnswerIndex;
  }

  /**
   * Makes the car faster and steer quicker, as a reward for a right answer
   */
  public applyBoost(): void {
    this.maxSpeed = Car.BASE_MAX_SPEED + 0.075;
    this.turnSpeed = Car.BASE_TURN_SPEED - 0.5;
  }

  /**
   * Makes the car slower and steer slower, after a wrong answer
   */
  public applyPenalty(): void {
    this.maxSpeed = Car.BASE_MAX_SPEED - 0.075;
    this.turnSpeed = Car.BASE_TURN_SPEED + 0.5;
  }

  /**
   * Removes a boost or penalty
   */
  public resetHandling(): void {
    this.maxSpeed = Car.BASE_MAX_SPEED;
    this.turnSpeed = Car.BASE_TURN_SPEED;
  }
}
