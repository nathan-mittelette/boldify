import twitterText from 'twitter-text';

export function countXPost(content: string) {
	const used = twitterText.parseTweet(content).weightedLength;
	return {
		used,
		remaining: 280 - used,
		state: used > 280 ? 'over' : used >= 260 ? 'warning' : 'normal'
	} as const;
}
