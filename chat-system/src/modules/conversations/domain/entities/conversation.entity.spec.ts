import { Conversation } from './conversation.entity';

describe('Conversation Entity', () => {
  const createdAt = new Date('2026-01-01T10:00:00.000Z');

  it('should create a valid conversation', () => {
    const conversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt,
    });

    expect(conversation.id).toBe('conversation-1');
    expect(conversation.participantIds).toEqual(['user-1', 'user-2']);
    expect(conversation.createdAt).toEqual(createdAt);
  });

  it('should reject an empty conversation id', () => {
    expect(() =>
      Conversation.create({
        id: '   ',
        participantIds: ['user-1', 'user-2'],
        createdAt,
      }),
    ).toThrow('Conversation id cannot be empty');
  });

  it('should reject fewer than two participants', () => {
    expect(() =>
      Conversation.create({
        id: 'conversation-1',
        participantIds: ['user-1'],
        createdAt,
      }),
    ).toThrow('Conversation must have at least two participants');
  });

  it('should reject an empty participant id', () => {
    expect(() =>
      Conversation.create({
        id: 'conversation-1',
        participantIds: ['user-1', '   '],
        createdAt,
      }),
    ).toThrow('Participant id cannot be empty');
  });

  it('should reject duplicate participants', () => {
    expect(() =>
      Conversation.create({
        id: 'conversation-1',
        participantIds: ['user-1', 'user-1'],
        createdAt,
      }),
    ).toThrow('Conversation participants must be unique');
  });

  it('should reject an invalid creation date', () => {
    expect(() =>
      Conversation.create({
        id: 'conversation-1',
        participantIds: ['user-1', 'user-2'],
        createdAt: new Date('invalid'),
      }),
    ).toThrow('Invalid conversation creation date');
  });

  it('should protect participants from external mutation', () => {
    const participantIds = ['user-1', 'user-2'];

    const conversation = Conversation.create({
      id: 'conversation-1',
      participantIds,
      createdAt,
    });

    participantIds.push('user-3');

    const retrievedParticipants = conversation.participantIds;
    retrievedParticipants.push('user-4');

    expect(conversation.participantIds).toEqual(['user-1', 'user-2']);
  });

  it('should protect creation date from external mutation', () => {
    const originalDate = new Date('2026-01-01T10:00:00.000Z');

    const conversation = Conversation.create({
      id: 'conversation-1',
      participantIds: ['user-1', 'user-2'],
      createdAt: originalDate,
    });

    originalDate.setFullYear(2030);

    const retrievedDate = conversation.createdAt;
    retrievedDate.setFullYear(2040);

    expect(conversation.createdAt).toEqual(new Date('2026-01-01T10:00:00.000Z'));
  });
});
