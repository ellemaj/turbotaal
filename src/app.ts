import BaseGame from './BaseGame.js';
import PlayerData from './data/PlayerData.js';

PlayerData.load();

const game: BaseGame = new BaseGame(document.getElementById('game') as HTMLCanvasElement);

window.addEventListener('load', () => {
  game.start();
});
