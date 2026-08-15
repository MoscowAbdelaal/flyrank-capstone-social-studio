// Approval statuses
const APPROVAL_STATUS = {
    DRAFT: 'draft',
    PENDING_APPROVAL: 'pending_approval',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    SCHEDULED: 'scheduled',
    PUBLISHED: 'published'
};

// In-memory approval store
let approvals = {};

function createApproval(campaignId, requestedBy = 'user') {
    const approval = {
        campaignId,
        requestedBy,
        status: APPROVAL_STATUS.PENDING_APPROVAL,
        requestedAt: new Date().toISOString(),
        reviewedBy: null,
        reviewedAt: null,
        comments: null
    };
    approvals[campaignId] = approval;
    return approval;
}

function getApproval(campaignId) {
    return approvals[campaignId] || null;
}

function approveCampaign(campaignId, reviewedBy = 'admin', comments = 'Approved') {
    const approval = approvals[campaignId];
    if (!approval) {
        throw new Error('Approval request not found');
    }
    approval.status = APPROVAL_STATUS.APPROVED;
    approval.reviewedBy = reviewedBy;
    approval.reviewedAt = new Date().toISOString();
    approval.comments = comments;
    return approval;
}

function rejectCampaign(campaignId, reviewedBy = 'admin', comments = 'Rejected') {
    const approval = approvals[campaignId];
    if (!approval) {
        throw new Error('Approval request not found');
    }
    approval.status = APPROVAL_STATUS.REJECTED;
    approval.reviewedBy = reviewedBy;
    approval.reviewedAt = new Date().toISOString();
    approval.comments = comments;
    return approval;
}

function canPublish(campaignId) {
    const approval = approvals[campaignId];
    if (!approval) return false;
    return approval.status === APPROVAL_STATUS.APPROVED || 
           approval.status === APPROVAL_STATUS.SCHEDULED;
}

function updateApprovalStatus(campaignId, status) {
    const approval = approvals[campaignId];
    if (!approval) {
        throw new Error('Approval request not found');
    }
    approval.status = status;
    return approval;
}

module.exports = {
    APPROVAL_STATUS,
    createApproval,
    getApproval,
    approveCampaign,
    rejectCampaign,
    canPublish,
    updateApprovalStatus
};
