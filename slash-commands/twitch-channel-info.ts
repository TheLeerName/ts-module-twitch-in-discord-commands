import Module, { TWITCH_MODULE_NAME } from "../index.js";
import { choicesTwitchChannel } from "./index.js";
import { EmbedBuilder } from "discord.js";

export const SLASH_COMMAND_TWITCH_CHANNEL_INFO_NAME = "twitch-channel-info";

export default () => Module.discord.slashCommands.make(SLASH_COMMAND_TWITCH_CHANNEL_INFO_NAME, c => {c
.setVersion(2)
.setType("global")
.setCooldown(5000)
.setDescription(`Sends info about specified twitch channel`)
.setDescriptionLocalization("ru", `Отправляет информацию об указанном Twitch-канале`)
.setAutocomplete(async(interaction) => {
	await interaction.respond(await choicesTwitchChannel.respond(interaction));
}).setChatInput(async(interaction) => {
	const start = Date.now();
	await interaction.deferReply();

	const query = interaction.options.getString("query", true);

	const args: any = {
		user: Module.discord.getUserNameAndID(interaction.user),
		query,
	};
	if (interaction.inCachedGuild()) {
		args.guild = Module.discord.getGuildNameAndID(interaction.guild);
		delete args.user;
		args.member = Module.discord.getGuildMemberNameAndID(interaction.member);
	}

	try {
		if (Module.twitch == null)
			throw new Error(`Модуль ${TWITCH_MODULE_NAME} недоступен`);

		const user = await Module.twitch.users.fetch({id: query, force: true});
		if (!user.isCached())
			throw new Error("Указанный Twitch-канал не существует или был забанен");
		const createdAtTimestamp = Math.floor(new Date(user.createdAt).getTime() / 1000);
		const msg = {embeds: [new EmbedBuilder()
			.setTitle(`:notepad_spiral: Информация twitch-канала ${user.name}`)
			.setThumbnail(user.profileImage)
			.setFields(
				{
					name: "ID",
					value: `\`${user.id}\``
				},
				{
					name: "Ссылка на канал",
					value: `<https://twitch.tv/${user.login}>`
				},
				{
					name: "Канал создан",
					value: `<t:${createdAtTimestamp}:R> (<t:${createdAtTimestamp}:F>)`
				}
			)
			.setColor("#77b255")
		]};
		if (user.broadcasterType != null)
			msg.embeds[0].addFields({name: "Тип канала", value: `\`${user.broadcasterType === "partner" ? "Партнёр" : "Компаньон"}\``});
		if (user.type != null)
			msg.embeds[0].addFields({name: "Тип пользователя", value: `\`${{admin: "Администратор", global_mod: "Модератор", staff: "Поддержка"}[user.type]}\``});
		if (user.description != null)
			msg.embeds[0].setDescription(user.description);
		if (user.offlineImage != null)
			msg.embeds[0].setImage(user.offlineImage);

		const stream = await Module.twitch.streams.fetch({userID: user.id, force: true});
		if (stream.isCached() && stream.live) {
			const startedAtTimestamp = Math.floor(new Date(stream.startedAt).getTime() / 1000)
			msg.embeds[0].addFields({
				name: "🔴 Текущий стрим",
				value: `Название: ${stream.title}${stream.gameName != null ? `\nИгра/категория: ${Module.twitch.translateToRU_gameName(stream.gameName)}` : ""}\nЗрителей: ${stream.viewerCount}\nНачат <t:${startedAtTimestamp}:R> (<t:${startedAtTimestamp}:F>)${stream.tags.length > 0 ? `\nТеги: ${stream.tags.join(", ")}` : ""}`
			});
			msg.embeds[0].setImage(stream.thumbnailURL);
			args.twitchStreamTitle = stream.title;
			if (stream.gameName != null)
				args.twitchStreamGame = `${stream.gameName} (${stream.gameID})`;
			args.twitchStreamStartedAt = stream.startedAt;
			args.twitchStreamTags = stream.tags;
			args.twitchStreamThumbnailURL = stream.thumbnailURL;
			args.twitchStreamViewerCount = stream.viewerCount;
		}
		msg.embeds[0].setFooter({text: `Время обработки: ${Module.core.humanizeDuration(Date.now() - start)}`});
		await interaction.editReply(msg);

		args.twitchChannel = `${user.name} (${user.id})`;
		args.twitchChannelDescription = user.description;
		args.twitchChannelCreatedAt = user.createdAt;
		args.twitchChannelBroadcasterType = user.broadcasterType;
		args.twitchChannelType = user.type;
		args.twitchChannelProfileImage = user.profileImage;
		args.twitchChannelOfflineImage = user.offlineImage;
		Module.log.info(`Command ${c.name} success`, {args});
	}
	catch(causedBy) {
		await interaction.editReply({embeds: [new EmbedBuilder()
			.setTitle(`:x: Ошибка!`)
			.setDescription(`\`\`\`\n${Module.core.errorToString(causedBy)}\n\`\`\``)
			.setColor("#dd2e44")
			.setFooter({text: `Время обработки: ${Module.core.humanizeDuration(Date.now() - start)}`})
		]});

		Module.log.error(`Command ${c.name} failed`, {causedBy, args});
	}
});
c.addStringOption(option => option
	.setName(choicesTwitchChannel.optionName)
	.setDescription("Twitch channel ID")
	.setDescriptionLocalization("ru", "ID Twitch-канала")
	.setMinLength(4)
	.setRequired(true)
	.setAutocomplete(true)
);return c});