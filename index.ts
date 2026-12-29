import * as Core from "../../index.js";
import { type Module as DiscordModule } from "../discord/index.js";
import { type Module as TwitchModule } from "../twitch/index.js";
import SlashCommandChannelInfo, { SLASH_COMMAND_TWITCH_CHANNEL_INFO_NAME } from "./slash-commands/twitch-channel-info.js";

export const DISCORD_MODULE_NAME = "discord" as const;
export const TWITCH_MODULE_NAME = "twitch" as const;

export class Module implements Core.IModule {
	readonly name = "twitch-in-discord-commands" as const;
	readonly doNotAutoAdd = true;
	readonly dependencies = [
		{name: DISCORD_MODULE_NAME},
		{name: TWITCH_MODULE_NAME, optional: true},
	] as const;
	readonly log!: Core.ModuleLogFunctions;
	readonly core!: Core.Core;
	readonly discord!: DiscordModule;
	readonly twitch?: TwitchModule;

	constructor() {
		Core.default.modules.setReadonlyFields(this, {core: Core.default});
		this.core.modules.onInitialize<DiscordModule>(this, DISCORD_MODULE_NAME, "before", module => this.beforeDiscordInitialize(module));
		this.core.modules.onInitialize<TwitchModule>(this, TWITCH_MODULE_NAME, "after", module => this.afterTwitchInitialize(module), {optional: true});
	}

	protected loggerInitialized = false;
	protected initLogger() {
		if (this.loggerInitialized) return;
		Core.default.modules.setReadonlyFields(this, {log: this.core.log.makeFunctions(this.name)});
		this.loggerInitialized = true;
	}

	protected beforeDiscordInitialize(discord: DiscordModule) {
		this.initLogger();
		this.core.modules.setReadonlyFields(this, {discord});

		this.discord
			.once("afterClientCreation", () => this.afterDiscordClientCreation());

		this.core.modules.instances.add(this);
	}

	protected afterTwitchInitialize(twitch: TwitchModule | string) {
		if (typeof twitch === "string") {
			this.initLogger();
			this.log.warn(`Slash command ${SLASH_COMMAND_TWITCH_CHANNEL_INFO_NAME} will return error`, {causedBy: `Module "${TWITCH_MODULE_NAME}" returned error on initializing`});
		}
		else
			this.core.modules.setReadonlyFields(this, {twitch});
	}

	protected afterDiscordClientCreation() {
		SlashCommandChannelInfo();
	}
}

export default new Module();
