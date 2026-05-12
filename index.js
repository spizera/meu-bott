require('dotenv').config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionsBitField
} = require('discord.js');

const config = require('./config.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

client.once('ready', () => {
  console.log(`Bot online: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.content === '!painel') {

    const embed = new EmbedBuilder()
      .setColor('#7d2ae8')
      .setTitle('💎 Gemas Disponíveis!')
      .setDescription(`
✅ taxa inclusa
✅ entrega rápida

📌 compre via ticket automático abaixo

💎 **Tabela de Preços**
• 1M = R$1,60
• 2M+ = R$1,50 por milhão

⚠ Apenas valores inteiros
      `)
      .setFooter({ text: 'Cursed Store' });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('comprar_gemas')
        .setLabel('Comprar Gemas')
        .setStyle(ButtonStyle.Primary),

      new ButtonBuilder()
        .setCustomId('encomenda')
        .setLabel('Fazer Encomenda')
        .setStyle(ButtonStyle.Secondary)
    );

    message.channel.send({
      embeds: [embed],
      components: [row]
    });
  }
});

client.on('interactionCreate', async (interaction) => {

  if (interaction.isButton()) {

    if (interaction.customId === 'comprar_gemas') {

      const modal = new ModalBuilder()
        .setCustomId('comprar_modal')
        .setTitle('Comprar Gemas');

      const quantidade = new TextInputBuilder()
        .setCustomId('quantidade')
        .setLabel('Quantidade em milhões')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: 5')
        .setRequired(true);

      const nick = new TextInputBuilder()
        .setCustomId('nick')
        .setLabel('Seu nick')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(quantidade),
        new ActionRowBuilder().addComponents(nick)
      );

      return interaction.showModal(modal);
    }
  }

  if (interaction.isModalSubmit()) {

    if (interaction.customId === 'comprar_modal') {

      const qtd = parseInt(interaction.fields.getTextInputValue('quantidade'));
      const nick = interaction.fields.getTextInputValue('nick');

      if (isNaN(qtd) || qtd <= 0) {
        return interaction.reply({
          content: 'Quantidade inválida.',
          ephemeral: true
        });
      }

      const price = qtd >= 2
        ? qtd * config.prices.bulk
        : qtd * config.prices.single;

      const guild = interaction.guild;

      let category = guild.channels.cache.find(
        c => c.name === config.ticketCategoryName &&
        c.type === ChannelType.GuildCategory
      );

      const ticket = await guild.channels.create({
        name: `ticket-${interaction.user.username}`,
        type: ChannelType.GuildText,
        parent: category?.id,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionsBitField.Flags.ViewChannel]
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages
            ]
          }
        ]
      });

      const closeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('fechar_ticket')
          .setLabel('Fechar Ticket')
          .setStyle(ButtonStyle.Danger)
      );

      const ticketEmbed = new EmbedBuilder()
        .setColor('#7d2ae8')
        .setTitle('🛒 Nova Compra')
        .setDescription(`
👤 Cliente: ${interaction.user}
🎮 Nick: ${nick}
💎 Quantidade: ${qtd}M
💰 Valor: R$${price.toFixed(2)}
        `);

      await ticket.send({
        content: '@here',
        embeds: [ticketEmbed],
        components: [closeRow]
      });

      interaction.reply({
        content: `Seu ticket foi criado: ${ticket}`,
        ephemeral: true
      });
    }

  }

  if (interaction.isButton()) {

    if (interaction.customId === 'fechar_ticket') {

      await interaction.reply({
        content: 'Ticket será fechado em 5 segundos.'
      });

      setTimeout(() => {
        interaction.channel.delete().catch(() => {});
      }, 5000);
    }
  }
});

client.login(process.env.TOKEN);