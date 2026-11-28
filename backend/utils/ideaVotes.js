export function applyVote(idea, userId, value) {
    const votes = idea.votes || []
    const index = votes.findIndex((entry) => String(entry.user) === String(userId))
    const previousValue = index === -1 ? 0 : votes[index].value

    if (previousValue === value) {
        votes.splice(index, 1)
        if (value === 1) idea.upvotes = Math.max(0, idea.upvotes - 1)
        else idea.downvotes = Math.max(0, idea.downvotes - 1)
    } else {
        if (previousValue === 1) idea.upvotes = Math.max(0, idea.upvotes - 1)
        if (previousValue === -1) idea.downvotes = Math.max(0, idea.downvotes - 1)

        if (index === -1) votes.push({ user: userId, value })
        else votes[index].value = value

        if (value === 1) idea.upvotes += 1
        else idea.downvotes += 1
    }

    idea.votes = votes
    return idea
}
