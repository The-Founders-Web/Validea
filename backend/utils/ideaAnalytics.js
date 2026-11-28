const MINIMUM_SAMPLE_SIZE = 5;
const MINIMUM_GROUP_SIZE = 3;

function ageBand(age) {
    if (!Number.isFinite(age)) return null;
    if (age < 18) return 'Under 18';
    if (age < 25) return '18–24';
    if (age < 35) return '25–34';
    if (age < 45) return '35–44';
    if (age < 55) return '45–54';
    if (age < 65) return '55–64';
    return '65+';
}

function groupDemographic(values) {
    const groups = new Map();
    let otherCount = 0;

    for (const value of values) {
        const label = typeof value === 'string' ? value.trim() : '';
        if (!label) continue;
        groups.set(label, (groups.get(label) || 0) + 1);
    }

    const visibleGroups = [];
    for (const [label, count] of groups) {
        if (count < MINIMUM_GROUP_SIZE) otherCount += count;
        else visibleGroups.push({ label, count });
    }
    if (otherCount) visibleGroups.push({ label: 'Other', count: otherCount });

    return visibleGroups.sort((first, second) => second.count - first.count || first.label.localeCompare(second.label));
}

export function getDemographicBreakdown(voters) {
    if (voters.length < MINIMUM_SAMPLE_SIZE) {
        return {
            available: false,
            minimumSampleSize: MINIMUM_SAMPLE_SIZE,
            ageBands: [],
            locations: [],
            genders: [],
        };
    }

    return {
        available: true,
        minimumSampleSize: MINIMUM_SAMPLE_SIZE,
        ageBands: groupDemographic(voters.map((voter) => ageBand(voter.age))),
        locations: groupDemographic(voters.map((voter) => voter.location)),
        genders: groupDemographic(voters.map((voter) => voter.gender)),
    };
}

function getUniqueVoters(votes, votersById) {
    const voterIds = new Set(votes.map((vote) => String(vote.user)));
    return [...voterIds].map((id) => votersById.get(id)).filter(Boolean);
}

export function buildIdeaStats(ideas, votersById) {
    const ideaStats = ideas.map((idea) => {
        const votes = idea.votes || [];
        const voters = getUniqueVoters(votes, votersById);
        const upvotes = votes.filter((vote) => vote.value === 1).length;
        const downvotes = votes.filter((vote) => vote.value === -1).length;
        const voteDemographics = {
            available: voters.length >= MINIMUM_SAMPLE_SIZE,
            minimumSampleSize: MINIMUM_SAMPLE_SIZE,
            upvotes: getDemographicBreakdown(getUniqueVoters(votes.filter((vote) => vote.value === 1), votersById)),
            downvotes: getDemographicBreakdown(getUniqueVoters(votes.filter((vote) => vote.value === -1), votersById)),
        };

        return {
            _id: String(idea._id),
            title: idea.title,
            upvotes,
            downvotes,
            totalVotes: upvotes + downvotes,
            uniqueVoters: voters.length,
            demographics: voteDemographics,
        };
    });

    const allVotes = ideas.flatMap((idea) => idea.votes || []);
    const voters = getUniqueVoters(allVotes, votersById);
    const upvotes = allVotes.filter((vote) => vote.value === 1).length;
    const downvotes = allVotes.filter((vote) => vote.value === -1).length;

    return {
        ideaCount: ideas.length,
        upvotes,
        downvotes,
        totalVotes: upvotes + downvotes,
        uniqueVoters: voters.length,
        demographics: {
            available: voters.length >= MINIMUM_SAMPLE_SIZE,
            minimumSampleSize: MINIMUM_SAMPLE_SIZE,
            upvotes: getDemographicBreakdown(getUniqueVoters(allVotes.filter((vote) => vote.value === 1), votersById)),
            downvotes: getDemographicBreakdown(getUniqueVoters(allVotes.filter((vote) => vote.value === -1), votersById)),
        },
        ideas: ideaStats.sort((first, second) => second.totalVotes - first.totalVotes),
    };
}
