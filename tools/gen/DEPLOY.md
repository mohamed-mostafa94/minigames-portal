# Deploying boxgames.online

These rules exist because of a specific incident on 7 December 2026: a deploy meant for a
preview went to production because the dashboard form's Preview radio took the click and
did not stick. The site served an unapproved build for about three minutes.

## The rule

Nothing reaches production that the owner's agent has not named as approved. A deploy is
not a way to answer a question about whether deploying works.

## Before any upload

1. Read the environment from the form's own state. Do not infer it from a click you made:
   the dashboard's "Create deployment" form defaults to **Production**, and the Preview
   radio has been observed to accept a click without changing the target.
2. If the form does not prove its own state, stop. Do not upload. Report it.
3. Assume Production unless the form proves otherwise.

## After any upload

1. Check the build tag on the host, not the dashboard's success page:

       curl -s https://boxgames.online/ | grep -o 'name="build" content="[0-9a-f]*"'

   The tag names the content commit, so it says which tree is actually being served.
2. Check at least two paths: the home page and one game page.
3. Check the sitemap count when the batch added or removed pages.
4. A URL that still answers 200 from the edge cache is not evidence of what is deployed:
   the same path with a query string goes to the current deployment. The cached copy
   carries its own build tag, so read it rather than assuming.

## Rolling back

Every deploy commit carries its own `deploy.zip`, so the approved artifact can be
redeployed from the raw URL of that commit without rebuilding anything:

    https://raw.githubusercontent.com/mohamed-mostafa94/minigames-portal/<deploy sha>/deploy.zip

## What a deploy commit is

`tools/gen/stamp_build.py <content sha>` writes the tag, then `deploy.zip` is built from
the tracked file list, then the content commit is amended. The deploy commit's parent is
the content it serves, and the tag on every page names that content commit.
