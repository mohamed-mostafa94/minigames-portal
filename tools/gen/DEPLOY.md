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

Rollback is a redeploy of the previous commit, which is tracked. `deploy.zip` is
gitignored and is not an artifact to rely on: the previous build tag names the tree
that was served, and that tree is the commit before the current one.

## A tag that lags

A data-only change (a title string, a catalogue entry, a copy file) can go live
without a restamp, so the tag can name the content commit one behind the tree
actually served. That is accepted: the next content commit restamps every page
naturally. Do not fix a lagging tag by rewriting a pushed commit or force-pushing
main; a tag that lags is a small lie, a rewritten main is a big one.

## What a deploy commit is

`tools/gen/stamp_build.py <content sha>` writes the tag, then `deploy.zip` is built from
the tracked file list, then the content commit is amended. The deploy commit's parent is
the content it serves, and the tag on every page names that content commit.
