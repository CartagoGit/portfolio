import { inject, Pipe, type PipeTransform } from '@angular/core';
import { TranslateService } from '../../../lang/translate.service';
import {
	arcadeLocalCopy,
	type IArcadeTextKey,
	isArcadeLocalCopyKey,
} from './arcade-copy.translation';

@Pipe({ name: 'arcadeText', pure: false, standalone: true })
export class ArcadeTextPipe implements PipeTransform {
	private readonly _translate = inject(TranslateService);

	transform(key: IArcadeTextKey, args?: Record<string, unknown>): string {
		/*
		 * The seventh game owns its copy inside the arcade, so the pipe reads
		 * the active locale and resolves the key against that copy. Every
		 * other key goes to the corpus the application shares, exactly as it
		 * did before.
		 */
		if (isArcadeLocalCopyKey(key))
			return arcadeLocalCopy(this._translate.locale(), key);
		return this._translate.t(`pages.demos.arcade.${key}`, args)();
	}
}
