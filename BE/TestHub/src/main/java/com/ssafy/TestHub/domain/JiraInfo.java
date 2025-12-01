package com.ssafy.TestHub.domain;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name="jira_info",
        uniqueConstraints = @UniqueConstraint(name="uq_jira_info_project", columnNames = "project_id"))
public class JiraInfo {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long jirainfoId;

    @OneToOne @JoinColumn(name = "project_id")
    private Project project;

    @Column(name="jira_domain", nullable=false, length=255)
    private String jiraDomain;

    @Column(name="project_key", nullable=false, length=255)
    private String projectKey;
}
