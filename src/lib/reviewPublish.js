/**
 * Publication d'un avis en attente.
 * 1. crée la ligne testimonials
 * 2. passe review_submissions à publie
 * Si l'étape 2 échoue, la ligne testimonials créée est supprimée.
 */
export async function publishWithRollback({ insertTestimonial, markPublished, deleteTestimonial }) {
  const created = await insertTestimonial();
  if (!created?.id) throw new Error("L'avis public n'a pas pu être créé.");
  try {
    await markPublished(created.id);
  } catch (error) {
    try {
      await deleteTestimonial(created.id);
    } catch {
      const fail = new Error(
        "La publication a échoué et l'avis public n'a pas pu être retiré. Ouvrez l'onglet Publiés et supprimez-le."
      );
      fail.code = "publish_orphan";
      fail.cause = error;
      throw fail;
    }
    const fail = new Error("La publication a échoué. L'avis n'a pas été mis en ligne.");
    fail.code = "publish_rollback";
    fail.cause = error;
    throw fail;
  }
  return created;
}

export function testimonialFromSubmission(submission) {
  return {
    author: submission.first_name,
    body: submission.body,
    rating: submission.rating,
    visit_context: submission.visit_context || null,
    source_type: "site",
    source: "Site",
    is_published: true,
    position: 0,
  };
}
