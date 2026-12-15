import re

"""The attribution tag on a GameMonetize embed.

GameMonetize credits a play to the site that sent it, and the only thing that says which site
that was is the gamedomain parameter on the embed URL. Four of our 139 GameMonetize pages
carried it; the other 135 sent their traffic with nothing on it, so those plays were not
counted for us. Every embed this site writes now carries it.
"""

SITE = "https://boxgames.online/"


def tagged(url):
    """The embed URL with gamedomain on it, for a host that asks for one."""
    if "gamemonetize" not in url or "gamedomain=" in url:
        return url
    return url + ("&" if "?" in url else "?") + "gamedomain=" + SITE

# Playgama counts a play the same way, and the only thing that says which partner sent it is the
# clid on the export URL (owner, 15 Dec 2026: without it the game still runs but the play is not
# credited). The value is the account's partner id, not a per-game setting.
PLAYGAMA_CLID = "p_0c7475ba-8686-4b0c-b124-759cb9eedd57"


def playgama(url, clid=PLAYGAMA_CLID):
    """The export URL with our clid on it. Any other clid already there is replaced."""
    if "playgama.com" not in url:
        return url
    url = re.sub(r"([?&])clid=[^&]*&?", r"\1", url).rstrip("?&")
    return url + ("&" if "?" in url else "?") + "clid=" + clid
