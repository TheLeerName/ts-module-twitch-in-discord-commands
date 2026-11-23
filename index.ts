import * as Core from "../../index.js";
import type { Module as DiscordModule } from "../discord/index.js";
import type { Module as TwitchModule } from "../twitch/index.js";
import SlashCommandChannelInfo from "./slash-commands/twitch-channel-info.js";

export class TwitchInDiscordCommandsModule implements Core.IModule {
	readonly initializeBefore = ["discord", "twitch"];
	readonly name = "twitch-in-discord-commands" as const;
	readonly log!: Core.ModuleLogFunctions;
	readonly core!: Core.Core;
	readonly discord!: DiscordModule;
	readonly twitch: PartialTwitchModule | TwitchModule = {
		name: "twitch",
	};

	isTwitchModuleAvailable(): this is (TwitchInDiscordCommandsModule & { twitch: TwitchModule }) {
		return (this.twitch as TwitchModule).on != null;
	}

	async initialize() {
		//throw new Error("nope.");

		const discord = Core.default.modules.getInstance<DiscordModule>("discord");
		if (discord == null) return;

		Core.default.modules.setReadonlyFields(this, {
			core: Core.default,
			log: Core.default.log.makeFunctions(this.name),
			discord,
		});

		this.discord
			.once("afterClientCreation", () => this.afterDiscordClientCreation());

		const twitch = Core.default.modules.getInstance<TwitchModule>(this.twitch.name);
		if (twitch == null) return;

		this.core.modules.setReadonlyFields(this, {
			twitch,
		});
	}

	protected afterDiscordClientCreation() {
		SlashCommandChannelInfo();
	}
}

export type PartialTwitchModule = Pick<TwitchModule, "name">;

export default new TwitchInDiscordCommandsModule();