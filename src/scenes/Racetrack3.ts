import CanvasRenderer from '../CanvasRenderer.js';
import Vector2 from '../Vector2.js';
import RacetrackScene, { AnswerBoxSpawn } from './RacetrackScene.js';
import Grid from '../Grid.js';
import { spelling } from '../questions/spelling.js';
import { COLUMNS3, ROWS3, COLLISIONS3 } from '../data/CollisionDataTrack3.js';


export default class Racetrack3 extends RacetrackScene {
  public constructor(boardSize: Vector2, canvas: HTMLCanvasElement) {
    super(boardSize, canvas, new Grid(COLUMNS3, ROWS3, COLLISIONS3));

    this.trackBackground = CanvasRenderer.loadNewImage('./assets/racetracks/race3.png');
    this.background = this.trackBackground;

    this.setCarStart(400, 1000, -1.57);
    this.loadTriggers();

    this.setQuestionData(spelling.normal);
  }

  private loadTriggers(): void {
    // Hardcoded from ./assets/racetracks/race3.json
    this.checkpoints = [
      { x: 64, y: 896, width: 192, height: 64, index: 0 },
      { x: 256, y: 64, width: 64, height: 192, index: 1 },
      { x: 384, y: 640, width: 192, height: 64, index: 2 },
      { x: 1280, y: 576, width: 192, height: 64, index: 3 },
      { x: 1024, y: 192, width: 192, height: 64, index: 4 },
      { x: 1408, y: 0, width: 64, height: 192, index: 5 },
      { x: 1664, y: 512, width: 192, height: 64, index: 6 }
    ];
    this.finish = { x: 896, y: 960, width: 64, height: 320 };
  }

  protected override createNewRace(): RacetrackScene {
    return new Racetrack3(this.boardSize, this.canvas);
  }

  /**
   * Puts the car at the pitstop exit of this track
   */
  public override moveCarToPitstopExit(): void {
    this.car.setStartPosition(window.innerWidth * 0.20, window.innerHeight, -1.55);
  }

  protected override getAnswerBoxSpawns(): AnswerBoxSpawn[] {
    void this.boardSize; // Dummy to fix ES-Lint error

    return [
      { x: 70, y: 600, direction: 'horizontal' },
      { x: 1670, y: 375, direction: 'horizontal' },
      { x: 900, y: 710, direction: 'vertical' },
    ];
  }

  /**
   * Return the trackId for the highscores
   *
   * @returns race3
   */
  protected override getTrackId(): string {
    void this.boardSize; // Dummy to fix ES-Lint error

    return 'race3';
  }
}
