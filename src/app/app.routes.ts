import type { Routes } from '@angular/router';

export const routes: Routes = [
	{
		path: ':locale',
		loadComponent: () => import('./page.component').then((module) => module.PageComponent),
		children: [
			{ path: '', loadComponent: () => import('../pages/home/home.page').then((module) => module.HomePageComponent), data: { page: 'home', order: 0, labelKey: 'chrome.header.navHome' } },
			{ path: 'work', loadComponent: () => import('../pages/work/work.page').then((module) => module.WorkPageComponent), data: { page: 'work', order: 1, labelKey: 'chrome.header.navWork' } },
			{ path: 'lab', loadComponent: () => import('../pages/lab/lab.page').then((module) => module.LabPageComponent), data: { page: 'lab', order: 3, labelKey: 'chrome.header.navLab' } },
			{ path: 'approach', loadComponent: () => import('../pages/approach/approach.page').then((module) => module.ApproachPageComponent), data: { page: 'approach', order: 4, labelKey: 'chrome.header.navAbout' } },
			{ path: 'knowledge', loadComponent: () => import('../pages/knowledge/knowledge.page').then((module) => module.KnowledgePageComponent), data: { page: 'knowledge', order: 5, labelKey: 'chrome.header.navKnowledge' } },
			{ path: 'docker', loadComponent: () => import('../pages/docker/docker.page').then((module) => module.DockerPageComponent), data: { page: 'docker', order: 6, labelKey: 'chrome.header.navDocker' } },
			{ path: 'demos', loadComponent: () => import('../pages/demos/demos.page').then((module) => module.DemosPageComponent), data: { page: 'demos', order: 2, labelKey: 'chrome.header.navDemos' } },
			{ path: 'contact', loadComponent: () => import('../pages/contact/contact.page').then((module) => module.ContactPageComponent), data: { page: 'contact', order: 7, labelKey: 'chrome.header.navContact' } },
			{ path: '**', redirectTo: '' },
		],
	},
	{ path: '', pathMatch: 'full', redirectTo: 'en' },
	{ path: '**', redirectTo: 'en' },
];
