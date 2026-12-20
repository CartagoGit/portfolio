import { TestBed } from '@angular/core/testing';
import { LunarRoverGameComponent } from './lunar-rover-game.component';

describe('LunarRoverGameComponent', () => {
	async function create(): Promise<LunarRoverGameComponent> {
		await TestBed.configureTestingModule({
			imports: [LunarRoverGameComponent],
		}).compileComponents();
		return TestBed.createComponent(LunarRoverGameComponent)
			.componentInstance;
	}

	it('starts a round, moves the rover and fires the cannon', async () => {
		const component = await create();
		expect(component.phase()).toBe('ready');
		component.start();
		expect(component.phase()).toBe('running');
		expect(component.statusKey()).toBe('running');

		component.move(1, 0);
		component.move(0, -1);
		component.fire();
		expect(component.shots()).toBe(1);
		expect(component.ore()).toBe(0);
		expect(component.lives()).toBe(3);
	});

	it('refuses to move or to fire a round that is not running', async () => {
		const component = await create();
		component.move(1, 0);
		component.fire();
		expect(component.shots()).toBe(0);
		component.start();
		component.reset();
		expect(component.phase()).toBe('ready');
		expect(component.shots()).toBe(0);
		expect(component.score()).toBe(0);
	});

	it('publishes the phase the rules end the round in', async () => {
		const component = await create();
		component.start();
		/*
		 * The round ends on its own rules: a rover that never moves collects
		 * the ore that reaches it and is hit by the boulders that reach it,
		 * so driving the simulation to its end proves the game ends.
		 */
		for (let step = 0; step < 6_000 && component.phase() === 'running'; step += 1)
			component.advance(1000 / 60);
		expect(['won', 'lost']).toContain(component.phase());
		expect(component.statusKey()).toBe(component.phase());
		expect(component.time()).toBeGreaterThanOrEqual(0);
	});

	it('aims a tap of the stage at the place of the plain it points at', async () => {
		const component = await create();
		component.start();
		const stage = document.createElement('div');
		stage.getBoundingClientRect = () =>
			({
				left: 0,
				top: 0,
				width: 640,
				height: 360,
			}) as DOMRect;
		component.onPointerDown({
			currentTarget: stage,
			clientX: 320,
			clientY: 200,
		} as unknown as PointerEvent);
		expect(component.shots()).toBe(1);
	});
});
