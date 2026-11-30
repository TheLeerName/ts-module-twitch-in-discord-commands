import Module from "../index.js";
import { type ApplicationCommandOptionChoiceData, Collection, type AutocompleteInteraction } from "discord.js";

export type Choices = {
	array: ApplicationCommandOptionChoiceData<string>[];
	lastModifiedTimestamp?: number;
};

export class ChoicesTwitchChannel extends Collection<string, Choices> {
	readonly maxSize = 500;
	readonly optionName = "query" as const;

	async respond(interaction: AutocompleteInteraction): Promise<Choices["array"]> {
		if (Module.twitch == null)
			return [];

		const focused = interaction.options.getFocused(true);
		if (focused.name !== this.optionName)
			return [];

		const dateNow = Date.now();
		let choices = this.get(focused.value);
		if (!choices) {
			choices = {array: []};
			this.set(focused.value, choices);
			if (this.size > this.maxSize)
				this.delete(this.firstKey()!);
		}
		if (choices.lastModifiedTimestamp == null || dateNow > choices.lastModifiedTimestamp + 60000) { // one minute
			while (choices.array.length > 0) choices.array.pop();

			if (focused.value.length > 0) {
				const users = await Module.twitch.users.search({query: focused.value, first: 5});
				for (const user of users.values()) choices.array.push({name: user.name, value: user.id});
			}

			choices.lastModifiedTimestamp = dateNow;
		}
		return choices.array;
	}
}
export const choicesTwitchChannel = new ChoicesTwitchChannel();