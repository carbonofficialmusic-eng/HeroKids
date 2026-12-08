---
name: Scrollbarer Web-Einstieg
description: Bestätigte Browser-Abweichung vom nativen Einstieg für Eltern- und Kinderboard.
---

Im Browser sollen Eltern- und Kinder-Einstieg dieselbe Motivgröße und Anordnung verwenden, mit dem großen Elternmotiv als Vorlage. Startmotiv und echte Karten samt Aufgabenbutton beziehungsweise Heldenbestätigung und Kinder-Zählern scrollen gemeinsam. Ein dezenter anklickbarer Abwärtshinweis führt zur noch nicht sichtbaren Auswahl. Die deaktivierten normalen Board-Inhalte werden währenddessen ausgeblendet.

**Why:** Am 26. Oktober 2026 zeigten die Screenshots unterschiedliche Motivgrößen; beim fixierten Eltern-Einstieg lagen die Buttons unerreichbar unterhalb des Monitors. Der Nutzer hat den gemeinsam scrollbareren Einstieg ausdrücklich genehmigt, allerdings ausschließlich für die Webversion.

**How to apply:** Browser auf allen Bildschirmgrößen von der nativen Capacitor-App unterscheiden, nicht Desktop mit Web gleichsetzen. In der nativen App bleibt der Einstieg im Hochformat fest (feste Motive, Starterelemente und blass scrollbare untere Inhalte unverändert); im nativen Querformat wechselt der Einstieg ebenfalls in den gemeinsam scrollbaren Ablauf, damit die Auswahl erreichbar bleibt. Keine globale Scrollsperre; Originalchat, Header und Dialoge erhalten. Nach erfolgreicher Auswahl wieder das normale Dashboard anzeigen.

Das Startmotiv soll auch beim Maximieren des Browserfensters bis zur gesamten Fensterbreite skalieren, nicht in einem begrenzten Board-Ausschnitt abgeschnitten werden. Das normale Board nach der ersten Skin-Auswahl darf davon ausdrücklich nicht betroffen sein.

**Why:** Der Nutzer hat die seitliche Begrenzung anhand mehrerer Fenstergrößen beanstandet und die Beschränkung auf die Phase vor der ersten Skin-Auswahl noch einmal klargestellt.

**How to apply:** Vollbreitenregeln ausschließlich an den aktiven Web-Einstieg binden; keine allgemeinen Container-, Board- oder Skin-Hintergrundregeln verändern.

Der Abwärtshinweis soll gut erkennbar näher am unteren Fensterrand stehen, nicht klein mitten über dem eingebetteten Willkommenstitel. Seine Beschriftung folgt der gewählten App-Sprache. Der gesamte Button soll ähnlich den App-Ladeanzeigen sanft pulsieren.

**Why:** Der Nutzer hat die unauffällige, über der Bildschrift liegende Schaltfläche anhand eines Screenshots beanstandet und einen auffälligeren sprachabhängigen Hinweis verlangt; anschließend hat er zusätzlich das Pulsieren des Buttons gewünscht.

**How to apply:** Den Hinweis nur im Web-Einstieg bei noch nicht sichtbarer Auswahl zeigen. Klick weiterhin direkt zur Auswahl führen; Bewegungsreduktion und Platz für die mobile Navigation respektieren.
