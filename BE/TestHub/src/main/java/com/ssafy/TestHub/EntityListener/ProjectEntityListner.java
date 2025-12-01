package com.ssafy.TestHub.EntityListener;

import com.ssafy.TestHub.domain.Project;
import com.ssafy.TestHub.domain.Video;
import com.ssafy.TestHub.util.DirectoryUtil;
import com.ssafy.TestHub.util.VideoUtil;
import jakarta.persistence.PostRemove;
import org.springframework.beans.factory.annotation.Autowired;

public class ProjectEntityListner {

    private static DirectoryUtil directoryUtil;

    @Autowired
    public void setdirectoryUtil(DirectoryUtil util) {
        ProjectEntityListner.directoryUtil = util;
    }

    @PostRemove
    public void onPostRemove(Project project) {
        if (project == null || project.getRelativeDirectory()==null) return;

        // 트랜잭션 커밋 성공 후에만 실제 파일 삭제
        org.springframework.transaction.support.TransactionSynchronizationManager
                .registerSynchronization(new org.springframework.transaction.support.TransactionSynchronization() {
                    @Override public void afterCommit() {
                        directoryUtil.directoryDelete(project.getRelativeDirectory());
                    }
                });
    }

}
