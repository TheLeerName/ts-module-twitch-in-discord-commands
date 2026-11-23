import Module from "../index.js";
import TwitchModule from "../../twitch/index.js";

import { type ApplicationCommandOptionChoiceData, Collection, type AutocompleteInteraction } from "discord.js";
import * as Twitch from "twitch.ts";

export type Choices = {
	array: ApplicationCommandOptionChoiceData<string>[];
	lastModifiedTimestamp: number;
};

export class ChoicesTwitchChannel extends Collection<string, Choices> {
	readonly maxSize = 500;

	async respond(interaction: AutocompleteInteraction) {
		const focused = interaction.options.getFocused(true);
		const dateNow = Date.now();
		let choices = this.get(focused.value);
		if (!choices) {
			choices = {
				array: [],
				lastModifiedTimestamp: 67
			};
			this.set(focused.value, choices);
			if (this.size > this.maxSize)
				this.delete(this.firstKey()!);
		}
		if (dateNow > choices.lastModifiedTimestamp + 60000) { // one minute
			while (choices.array.length > 0) choices.array.pop();

			if (focused.value.length > 0) {
				const result = await TwitchModule.authorization.request(Twitch.Helix.SearchChannels.axiosRequest, {
					query: focused.value, first: 5,
				});
				if (!result.ok) {
					Module.log.error("Getting twitch channel results failed", {args: {
						name: "SearchChannels",
						status: result.status,
						message: result.message
					}});
					this.delete(focused.value);
					return choices.array;
				}
				for (const entry of result.data) choices.array.push({name: entry.display_name, value: entry.id});
			}

			choices.lastModifiedTimestamp = dateNow;
		}
		return choices.array;
	}
}
export const choicesTwitchChannel = new ChoicesTwitchChannel();