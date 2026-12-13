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
