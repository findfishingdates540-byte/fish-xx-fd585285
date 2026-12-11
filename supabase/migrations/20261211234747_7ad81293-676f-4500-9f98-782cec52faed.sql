-- Feed social tables: signed-in members only
DROP POLICY IF EXISTS "Anyone can view comments" ON public.feed_comments;
CREATE POLICY "Members can view comments" ON public.feed_comments
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view likes" ON public.feed_likes;
CREATE POLICY "Members can view likes" ON public.feed_likes
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Users can view all reposts" ON public.post_reposts;
CREATE POLICY "Members can view reposts" ON public.post_reposts
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view comment reactions" ON public.feed_comment_reactions;
CREATE POLICY "Members can view comment reactions" ON public.feed_comment_reactions
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view follows" ON public.user_follows;
CREATE POLICY "Members can view follows" ON public.user_follows
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

REVOKE SELECT ON public.feed_comments, public.feed_likes, public.post_reposts,
  public.feed_comment_reactions, public.user_follows FROM anon;

-- Team followers: own rows, the team's captain, admins
DROP POLICY IF EXISTS "Anyone can view team followers" ON public.team_followers;
CREATE POLICY "Followers visible to self, captain and admins" ON public.team_followers
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR public.is_team_captain((SELECT auth.uid()), team_id)
    OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
  );

-- Championship teams: signed-in members, payment reference hidden
DROP POLICY IF EXISTS "Anyone can view championship teams" ON public.championship_teams;
CREATE POLICY "Members can view championship teams" ON public.championship_teams
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

REVOKE SELECT ON public.championship_teams FROM anon, authenticated;
GRANT SELECT (id, championship_id, team_id, registered_by, calcutta_paid, calcutta_paid_at,
  total_points, qualifying_catches, distinct_species, final_placement, created_at, updated_at)
  ON public.championship_teams TO authenticated;

-- Tournament participants: hide rosters of draft tournaments
DROP POLICY IF EXISTS "Anyone can view participants" ON public.tournament_participants;
CREATE POLICY "Participants of published tournaments are visible" ON public.tournament_participants
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.tournaments t
      WHERE t.id = tournament_participants.tournament_id
        AND (t.status <> 'draft'::public.tournament_status OR t.created_by = (SELECT auth.uid()))
    )
  );

-- Photo challenge entries / votes: only for challenges the member can see, or own rows
DROP POLICY IF EXISTS "Anyone can view entries" ON public.photo_challenge_entries;
CREATE POLICY "Entries of visible challenges are viewable" ON public.photo_challenge_entries
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.photo_challenges pc WHERE pc.id = photo_challenge_entries.challenge_id)
  );

REVOKE SELECT ON public.photo_challenge_entries FROM anon, authenticated;
GRANT SELECT (id, challenge_id, user_id, photo_url, caption, has_paid, created_at, captured_at)
  ON public.photo_challenge_entries TO authenticated;

DROP POLICY IF EXISTS "Anyone can view votes" ON public.photo_challenge_votes;
CREATE POLICY "Votes of visible challenges are viewable" ON public.photo_challenge_votes
  FOR SELECT TO authenticated USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (SELECT 1 FROM public.photo_challenges pc WHERE pc.id = photo_challenge_votes.challenge_id)
  );

-- Support tickets: submit only as yourself (or anonymously), as a fresh open ticket
DROP POLICY IF EXISTS "Anyone can submit tickets" ON public.support_tickets;
CREATE POLICY "Submit tickets as yourself" ON public.support_tickets
  FOR INSERT TO anon, authenticated WITH CHECK (
    (user_id IS NULL OR user_id = (SELECT auth.uid()))
    AND status = 'open'
    AND assigned_to IS NULL
    AND resolved_at IS NULL
  );

-- Storage: bind uploads to the uploader
DROP POLICY IF EXISTS "Authenticated users can upload review photos" ON storage.objects;
CREATE POLICY "Users can upload own review photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'review-photos'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Authenticated users can upload spot photos" ON storage.objects;
CREATE POLICY "Owners and staff can upload spot photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'spot-photos'
    AND (
      (storage.foldername(name))[1] = (SELECT auth.uid())::text
      OR public.has_role((SELECT auth.uid()), 'admin'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'moderator'::public.app_role)
      OR public.has_role((SELECT auth.uid()), 'data_entry'::public.app_role)
    )
  );