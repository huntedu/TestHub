package com.ssafy.TestHub.EntityListener;

import com.ssafy.TestHub.domain.Announcement;
import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.util.DirectoryUtil;
import jakarta.persistence.PostRemove;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;

@Slf4j
public class AnnouncementEntityListner {

    private static DirectoryUtil directoryUtil;

    @Autowired
    public void setdirectoryUtil(DirectoryUtil util) {
        AnnouncementEntityListner.directoryUtil = util;
    }

    @PostRemove
    public void onPostRemove(Announcement announcement) {
        if (announcement == null || announcement.getRelativeDirectory()==null) return;
        log.info("해당하는 공고 삭제 삭제");
        // 트랜잭션 커밋 성공 후에만 실제 파일 삭제
        org.springframework.transaction.support.TransactionSynchronizationManager
                .registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override public void afterCommit() {
                        directoryUtil.directoryDelete(announcement.getRelativeDirectory());
                    }
                });
    }

}
