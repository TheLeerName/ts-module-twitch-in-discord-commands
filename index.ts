import * as Core from "../../index.js";
import { type Module as DiscordModule } from "../discord/index.js";
import { type Module as TwitchModule } from "../twitch/index.js";
import SlashCommandChannelInfo from "./slash-commands/twitch-channel-info.js";

export const DISCORD_MODULE_NAME = "discord" as const;
export const TWITCH_MODULE_NAME = "twitch" as const;

export class Module implements Core.IModule {
	readonly name = "twitch-in-discord-commands" as const;
	readonly log!: Core.ModuleLogFunctions;
	readonly core!: Core.Core;
	readonly discord: DiscordModule;
	readonly twitch?: TwitchModule;

	constructor() {
		//throw new Error("nope.");

		Core.default.modules.setReadonlyFields(this, {core: Core.default});
		this.core.modules.instances.delete(this);
		this.core.modules.onInitialize<DiscordModule>(this, DISCORD_MODULE_NAME, "before", module => this.beforeDiscordInitialize(module));
		this.core.modules.onInitialize<TwitchModule>(this, TWITCH_MODULE_NAME, "after", module => this.afterTwitchInitialize(module));
	}

	protected beforeDiscordInitialize(discord: DiscordModule) {
		this.core.modules.setReadonlyFields(this, {
			log: this.core.log.makeFunctions(this.name),
			discord,
		});

		this.discord
			.once("afterClientCreation", () => this.afterDiscordClientCreation());

		this.core.modules.instances.add(this);
	}

	protected afterTwitchInitialize(twitch: TwitchModule | string) {
		if (typeof twitch === "string") {
			this.log.warn(`Slash command ${SlashCommandChannelInfo().name} will return error`, {causedBy: `Module "${TWITCH_MODULE_NAME}" returned error on initializing`});
		}
		else
			this.core.modules.setReadonlyFields(this, {twitch});
	}

	protected afterDiscordClientCreation() {
		SlashCommandChannelInfo();
	}
}

export default new Module();